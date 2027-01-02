import { Prisma } from "@prisma/client";
import {
  STRENGTH_TRAIT_PREFIX,
  validateGameState,
  type DifficultyLevel,
  type GameStateTemplate,
  type HeroRelation,
  type HeroSlotRef,
  type ValidationIssue,
} from "@/ecosystems/living-chronicles/game-state";
import { readGameLevel, readGenerationSettings } from "@/ecosystems/living-chronicles/lib/generation-settings";
import type {
  GameStateDto,
  GenerationSettings,
  ValidationIssueDto,
} from "@/ecosystems/living-chronicles/types/game-state-dto";
import { db } from "@/lib/db";
import { touchGame } from "@/server/touch-game";
import type { z } from "zod";
import {
  toCheckDefinition,
  toCheckDto,
  toEndingDefinition,
  toEndingDto,
  toOutcomeDefinition,
  toOutcomeDto,
  toVariableDefinition,
  toVariableDto,
} from "./game-state-mappers";
import { remapTags, type TagRemap } from "./dice-rows";
import {
  hiddenTableSchema,
  type GameStateInput,
  type SceneCheckInput,
  type SceneOutcomeInput,
} from "./game-state-schemas";
import { keepKnownIds, syncById } from "./sync-by-id";

type Tx = Prisma.TransactionClient;

export class GameStateInvalidError extends Error {
  constructor(public issues: ValidationIssueDto[]) {
    super("Game state is invalid");
    this.name = "GameStateInvalidError";
  }
}

/** Unsaved changes to check together with what is already stored. */
export type StateOverrides = {
  level?: DifficultyLevel | null;
  variables?: GameStateInput["variables"];
  endings?: GameStateInput["endings"];
  traitKeys?: string[];
  /** A slot without `tags` keeps the stored ones. */
  heroSlots?: HeroSlotRef[];
  skillTags?: string[];
  relations?: HeroRelation[];
  /** Skill keys being renamed or removed, applied to stored checks. */
  remapTag?: TagRemap;
  scene?: {
    id: string;
    checks: SceneCheckInput[];
    outcomes: SceneOutcomeInput[];
    isHazardous?: boolean;
    hiddenTable?: z.infer<typeof hiddenTableSchema> | null;
  };
};

async function loadStoredState(tx: Tx, gameId: string) {
  return tx.gameTemplate.findUniqueOrThrow({
    where: { id: gameId },
    select: {
      generationSettings: true,
      variables: { orderBy: { order: "asc" } },
      endings: { orderBy: { order: "asc" } },
      traits: { orderBy: { order: "asc" }, select: { key: true } },
      heroSlots: { orderBy: { order: "asc" }, select: { id: true, key: true, tags: true } },
      skillTags: { orderBy: { order: "asc" }, select: { key: true } },
      heroRelations: { select: { slotAId: true, slotBId: true, kind: true } },
      scenes: {
        orderBy: { order: "asc" },
        select: {
          id: true,
          sceneKey: true,
          isHazardous: true,
          hiddenTable: true,
          checks: { orderBy: { order: "asc" } },
          outcomes: { orderBy: { order: "asc" } },
        },
      },
    },
  });
}

function toIssueDto(issue: ValidationIssue, sceneKeys: string[]): ValidationIssueDto {
  const sceneIndex = /^scenes\[(\d+)\]/.exec(issue.path)?.[1];
  return {
    code: issue.code,
    path: issue.path,
    sceneKey: sceneIndex === undefined ? null : (sceneKeys[Number(sceneIndex)] ?? null),
  };
}

/** Validates stored state with overrides applied; throws on errors, returns warnings. */
export async function validateStateWith(
  tx: Tx,
  gameId: string,
  overrides: StateOverrides,
): Promise<ValidationIssueDto[]> {
  const stored = await loadStoredState(tx, gameId);
  const storedTags = new Map(stored.heroSlots.map((slot) => [slot.id, slot.tags]));
  const heroSlots = (overrides.heroSlots ?? stored.heroSlots).map((slot) => ({
    ...slot,
    tags: slot.tags ?? storedTags.get(slot.id) ?? [],
  }));
  const slotIds = new Set(heroSlots.map((slot) => slot.id));
  const level = overrides.level !== undefined ? overrides.level : readGameLevel(stored.generationSettings);
  // Hidden tables are extended-only and editable only there, so they never block a standard game
  // or the switch of level itself.
  const checksStoredTables = level === "EXTENDED" && overrides.level === undefined;
  // Removing a hero slot nulls its checks (onDelete: SetNull), so mirror that here.
  const keepSlot = (heroSlotId: string | null) => (heroSlotId && slotIds.has(heroSlotId) ? heroSlotId : null);
  // releaseRemovedHeroes takes the strength of a removed hero off the checks.
  const removedStrengths = new Set(
    stored.heroSlots.filter((slot) => !slotIds.has(slot.id)).map((slot) => `${STRENGTH_TRAIT_PREFIX}${slot.key}`),
  );

  const template: GameStateTemplate = {
    level,
    variables: (overrides.variables ?? stored.variables.map(toVariableDto)).map(toVariableDefinition),
    endings: (overrides.endings ?? stored.endings.map(toEndingDto)).map(toEndingDefinition),
    traitKeys: overrides.traitKeys ?? stored.traits.map((trait) => trait.key),
    heroSlots,
    skillTags: overrides.skillTags ?? stored.skillTags.map((tag) => tag.key),
    // Removing a hero slot cascades its relations.
    relations:
      overrides.relations ??
      stored.heroRelations.filter(({ slotAId, slotBId }) => slotIds.has(slotAId) && slotIds.has(slotBId)),
    scenes: stored.scenes.map((scene) => {
      const replaced = overrides.scene?.id === scene.id ? overrides.scene : null;
      const checks = replaced?.checks ?? scene.checks.map(toCheckDto);
      const outcomes = replaced?.outcomes ?? scene.outcomes.map(toOutcomeDto);
      const storedTable = hiddenTableSchema.safeParse(scene.hiddenTable);
      const hiddenTable =
        replaced?.hiddenTable !== undefined
          ? replaced.hiddenTable
          : checksStoredTables && storedTable.success
            ? storedTable.data
            : null;
      return {
        key: scene.sceneKey,
        isHazardous: replaced?.isHazardous ?? scene.isHazardous,
        hiddenTable,
        checks: checks.map((check, index) => {
          const requiredTag = check.requiredTag ?? null;
          return toCheckDefinition(
            {
              ...check,
              traitKey: check.traitKey && removedStrengths.has(check.traitKey) ? null : check.traitKey,
              heroSlotId: keepSlot(check.heroSlotId),
              favoredSlotId: keepSlot(check.favoredSlotId ?? null),
              requiredTag:
                requiredTag && overrides.remapTag ? (remapTags([requiredTag], overrides.remapTag)[0] ?? null) : requiredTag,
            },
            index,
          );
        }),
        outcomes: outcomes.map(toOutcomeDefinition),
      };
    }),
  };

  const sceneKeys = stored.scenes.map((scene) => scene.sceneKey);
  const result = validateGameState(template);
  if (result.errors.length > 0) {
    throw new GameStateInvalidError(result.errors.map((issue) => toIssueDto(issue, sceneKeys)));
  }
  return result.warnings.map((issue) => toIssueDto(issue, sceneKeys));
}

export async function getGameState(gameId: string): Promise<GameStateDto> {
  const stored = await loadStoredState(db, gameId);
  let warnings: ValidationIssueDto[] = [];
  let errors: ValidationIssueDto[] = [];
  try {
    warnings = await validateStateWith(db, gameId, {});
  } catch (error) {
    // Stored state predating validation still loads; the editor lists its errors.
    if (!(error instanceof GameStateInvalidError)) throw error;
    errors = error.issues;
  }
  return {
    variables: stored.variables.map(toVariableDto),
    endings: stored.endings.map(toEndingDto),
    warnings,
    errors,
  };
}

const nullableJson = (value: Prisma.InputJsonValue | null) => value ?? Prisma.DbNull;

export async function saveGameState(gameId: string, input: GameStateInput): Promise<GameStateDto> {
  const warnings = await db.$transaction(async (tx) => {
    const result = await validateStateWith(tx, gameId, { variables: input.variables, endings: input.endings });
    const existing = await tx.gameTemplate.findUniqueOrThrow({
      where: { id: gameId },
      select: { variables: { select: { id: true } }, endings: { select: { id: true } } },
    });

    await syncById(existing.variables.map((row) => row.id), input.variables, {
      remove: (ids) => tx.gameVariable.deleteMany({ where: { gameId, id: { in: ids } } }),
      update: (id, row, index) => tx.gameVariable.update({ where: { id }, data: variableData(row, index) }),
      create: (row, index) => tx.gameVariable.create({ data: { gameId, ...variableData(row, index) } }),
    });
    await syncById(existing.endings.map((row) => row.id), input.endings, {
      remove: (ids) => tx.gameEnding.deleteMany({ where: { gameId, id: { in: ids } } }),
      update: (id, row, index) => tx.gameEnding.update({ where: { id }, data: endingData(row, index) }),
      create: (row, index) => tx.gameEnding.create({ data: { gameId, ...endingData(row, index) } }),
    });
    await touchGame(tx, gameId);
    return result;
  });

  const state = await getGameState(gameId);
  return { ...state, warnings };
}

export function variableData(row: GameStateInput["variables"][number], index: number) {
  return {
    order: index + 1,
    key: row.key,
    labelRu: row.labelRu,
    labelEn: row.labelEn,
    kind: row.kind,
    minValue: row.kind === "COUNTER" ? row.minValue : null,
    maxValue: row.kind === "COUNTER" ? row.maxValue : null,
    initialValue: row.initialValue,
    options: nullableJson(row.kind === "CHOICE" ? row.options : null),
    visibleToPlayers: row.visibleToPlayers,
  };
}

export function endingData(row: GameStateInput["endings"][number], index: number) {
  return {
    order: index + 1,
    key: row.key,
    titleRu: row.titleRu,
    titleEn: row.titleEn,
    conditions: row.isFallback ? [] : row.conditions,
    isFallback: row.isFallback,
    leaningRu: row.leaningRu || null,
    leaningEn: row.leaningEn || null,
    epilogueRu: row.epilogueRu,
    epilogueEn: row.epilogueEn,
  };
}

/** Called inside the scene save transaction, after the scene is known to belong to the game. */
export async function syncSceneChecksAndOutcomes(
  tx: Tx,
  sceneId: string,
  checks: SceneCheckInput[],
  outcomes: SceneOutcomeInput[],
): Promise<void> {
  const existing = await tx.gameScene.findUniqueOrThrow({
    where: { id: sceneId },
    select: { checks: { select: { id: true } }, outcomes: { select: { id: true } } },
  });

  // One write per list: a big scene saved row by row takes seconds on a remote database.
  const checkIds = keepKnownIds(existing.checks.map((row) => row.id), checks);
  await tx.gameSceneCheck.deleteMany({ where: { sceneId } });
  await tx.gameSceneCheck.createMany({
    data: checks.map((row, index) => ({ id: checkIds[index], sceneId, ...checkData(row, index) })),
  });
  const outcomeIds = keepKnownIds(existing.outcomes.map((row) => row.id), outcomes);
  await tx.gameSceneOutcome.deleteMany({ where: { sceneId } });
  await tx.gameSceneOutcome.createMany({
    data: outcomes.map((row, index) => ({ id: outcomeIds[index], sceneId, ...outcomeData(row, index) })),
  });
}

export function checkData(row: SceneCheckInput, index: number) {
  return {
    order: index + 1,
    group: row.group,
    mode: row.mode,
    die: row.die,
    traitKey: row.traitKey,
    dc: row.dc,
    heroSlotId: row.heroSlotId,
    requiredTag: row.mode === "SKILL" ? (row.requiredTag ?? null) : null,
    favoredSlotId: row.mode === "SKILL" ? (row.favoredSlotId ?? null) : null,
    taskKey: row.taskKey ?? null,
    labelRu: row.labelRu ?? "",
    labelEn: row.labelEn ?? "",
  };
}

export function outcomeData(row: SceneOutcomeInput, index: number) {
  return {
    order: index + 1,
    group: row.group,
    labelRu: row.labelRu,
    labelEn: row.labelEn,
    match: nullableJson(row.match),
    textRu: row.textRu || null,
    textEn: row.textEn || null,
    effects: row.effects,
  };
}

/** Merges into the stored JSON so stage 2 fields (variable count, languages) are kept. */
export async function saveGenerationSettings(
  gameId: string,
  settings: GenerationSettings,
): Promise<{ settings: GenerationSettings; warnings: ValidationIssueDto[] }> {
  return db.$transaction(async (tx) => {
    // The level picks the scale die, so existing scale checks must still fit.
    const warnings = await validateStateWith(tx, gameId, { level: settings.level });
    const game = await tx.gameTemplate.findUniqueOrThrow({
      where: { id: gameId },
      select: { generationSettings: true },
    });
    const stored = game.generationSettings;
    const current = typeof stored === "object" && stored !== null && !Array.isArray(stored) ? stored : {};
    const merged = { ...current, ...settings };
    await tx.gameTemplate.update({ where: { id: gameId }, data: { generationSettings: merged } });
    return { settings: readGenerationSettings(merged), warnings };
  });
}
