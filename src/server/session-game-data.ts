import type {
  GameEnding,
  GameHeroRelation,
  GameHeroSlot,
  GameScene,
  GameSceneCheck,
  GameSceneOutcome,
  GameSkillTag,
  GameTrait,
  GameVariable,
  Prisma,
} from "@prisma/client";
import { z } from "zod";
import type {
  Condition,
  DifficultyLevel,
  Effect,
  OutcomeMatch,
  VariableValue,
} from "@/ecosystems/living-chronicles/game-state";
import { readAddOns, readGameAddOns, readSceneAddOns } from "@/ecosystems/living-chronicles/add-ons/schema";
import { diceConfigSchema, hiddenTableSchema } from "@/ecosystems/living-chronicles/server/game-state-schemas";
import type { RoomGameData } from "@/session-engine/room-game";

const variableValueSchema = z.union([z.number(), z.boolean(), z.string()]);

const effectSchema = z.union([
  z.object({ variableKey: z.string(), op: z.literal("add"), value: z.number() }),
  z.object({ variableKey: z.string(), op: z.literal("set"), value: variableValueSchema }),
]);

const conditionSchema = z.object({
  variableKey: z.string(),
  op: z.enum(["eq", "neq", "gte", "lte", "gt", "lt"]),
  value: variableValueSchema,
});

const matchSchema = z.union([
  z.object({ result: z.enum(["success", "failure"]) }),
  z.object({ min: z.number().int(), max: z.number().int() }),
]);

const optionsSchema = z.array(
  z.object({ key: z.string(), labelRu: z.string(), labelEn: z.string() }),
);

const generationSettingsSchema = z.object({
  level: z.enum(["STANDARD", "EXTENDED"]).optional(),
});

// Template JSON is validated on save; malformed rows degrade to "no data" instead of breaking the session.
function parseOr<T>(schema: z.ZodType<T>, value: unknown, fallback: T): T {
  const parsed = schema.safeParse(value);
  return parsed.success ? parsed.data : fallback;
}

/** Game relations getRoomState loads for the session's template. */
export const sessionGameDataInclude = {
  heroSlots: { orderBy: { order: "asc" } },
  traits: { orderBy: { order: "asc" } },
  variables: { orderBy: { order: "asc" } },
  endings: { orderBy: { order: "asc" } },
  skillTags: { orderBy: { order: "asc" } },
  heroRelations: true,
  scenes: {
    orderBy: { order: "asc" },
    select: {
      sceneKey: true,
      order: true,
      isHazardous: true,
      hasPersonalEndings: true,
      hiddenTable: true,
      addOnData: true,
      tasks: { orderBy: { order: "asc" }, select: { id: true, key: true } },
      checks: { orderBy: { order: "asc" } },
      outcomes: { orderBy: { order: "asc" } },
    },
  },
} satisfies Prisma.GameTemplateInclude;

type GameWithSessionData = {
  generationSettings: Prisma.JsonValue | null;
  addOnData: Prisma.JsonValue | null;
  heroSlots: GameHeroSlot[];
  traits: GameTrait[];
  variables: GameVariable[];
  endings: GameEnding[];
  diceConfig: Prisma.JsonValue | null;
  skillTags: GameSkillTag[];
  heroRelations: GameHeroRelation[];
  scenes: (Pick<GameScene, "sceneKey" | "order" | "isHazardous" | "hasPersonalEndings" | "hiddenTable" | "addOnData"> & {
    tasks: { id: string; key: string | null }[];
    checks: GameSceneCheck[];
    outcomes: GameSceneOutcome[];
  })[];
};

function toLevel(settings: Prisma.JsonValue | null): DifficultyLevel | null {
  return parseOr(generationSettingsSchema, settings, {}).level ?? null;
}

export function toRoomGameData(game: GameWithSessionData): RoomGameData {
  return {
    level: toLevel(game.generationSettings),
    addOns: readAddOns(game.generationSettings),
    ...readGameAddOns(game.addOnData),
    variables: game.variables.map((variable) => ({
      key: variable.key,
      order: variable.order,
      labelRu: variable.labelRu,
      labelEn: variable.labelEn,
      kind: variable.kind,
      minValue: variable.minValue,
      maxValue: variable.maxValue,
      initialValue: parseOr<VariableValue>(variableValueSchema, variable.initialValue, 0),
      options: variable.options === null ? null : parseOr(optionsSchema, variable.options, []),
      visibleToPlayers: variable.visibleToPlayers,
    })),
    endings: game.endings.map((ending) => ({
      key: ending.key,
      order: ending.order,
      conditions: parseOr<Condition[]>(z.array(conditionSchema), ending.conditions, []),
      isFallback: ending.isFallback,
      titleRu: ending.titleRu,
      titleEn: ending.titleEn,
      leaningRu: ending.leaningRu,
      leaningEn: ending.leaningEn,
      epilogueRu: ending.epilogueRu,
      epilogueEn: ending.epilogueEn,
    })),
    scenes: game.scenes.map((scene) => ({
      sceneKey: scene.sceneKey,
      order: scene.order,
      isHazardous: scene.isHazardous,
      hasPersonalEndings: scene.hasPersonalEndings,
      hiddenTable: parseOr(hiddenTableSchema.nullable(), scene.hiddenTable, null),
      addOns: readSceneAddOns(scene.addOnData),
      tasks: scene.tasks,
      checks: scene.checks.map((check) => ({
        id: check.id,
        order: check.order,
        group: check.group,
        mode: check.mode,
        die: check.die,
        traitKey: check.traitKey,
        dc: check.dc,
        heroSlotId: check.heroSlotId,
        requiredTag: check.requiredTag,
        favoredSlotId: check.favoredSlotId,
        taskKey: check.taskKey,
        labelRu: check.labelRu,
        labelEn: check.labelEn,
      })),
      outcomes: scene.outcomes.map((outcome) => ({
        id: outcome.id,
        order: outcome.order,
        group: outcome.group,
        match: parseOr<OutcomeMatch | null>(matchSchema, outcome.match, null),
        effects: parseOr<Effect[]>(z.array(effectSchema), outcome.effects, []),
        labelRu: outcome.labelRu,
        labelEn: outcome.labelEn,
        textRu: outcome.textRu,
        textEn: outcome.textEn,
      })),
    })),
    traits: game.traits.map((trait) => ({
      id: trait.id,
      key: trait.key,
      labelRu: trait.labelRu,
      labelEn: trait.labelEn,
    })),
    heroSlots: game.heroSlots.map((slot) => ({ id: slot.id, key: slot.key, tags: slot.tags })),
    diceConfig: parseOr(diceConfigSchema.nullable(), game.diceConfig, null),
    skillTags: game.skillTags.map(({ key, labelRu, labelEn }) => ({ key, labelRu, labelEn })),
    relations: game.heroRelations.map(({ slotAId, slotBId, kind, noteRu, noteEn }) => ({
      slotAId,
      slotBId,
      kind,
      noteRu,
      noteEn,
    })),
  };
}
