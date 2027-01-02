import type {
  GameEnding,
  GameScene,
  GameSceneCheck,
  GameSceneIllustration,
  GameSceneOutcome,
  GameSceneTask,
  GameVariable,
} from "@prisma/client";
import { z } from "zod";
import type {
  CheckDefinition,
  EndingDefinition,
  OutcomeDefinition,
  VariableDefinition,
} from "@/ecosystems/living-chronicles/game-state";
import type {
  EditorSceneDto,
  GameEndingDto,
  GameVariableDto,
  SceneCheckDto,
  SceneOutcomeDto,
} from "@/ecosystems/living-chronicles/types/game-state-dto";
import {
  choiceOptionSchema,
  conditionSchema,
  effectSchema,
  hiddenTableSchema,
  outcomeMatchSchema,
  variableValueSchema,
} from "./game-state-schemas";

/** Stored JSON is parsed leniently: a broken value becomes empty instead of failing the page. */
function readJson<T>(schema: z.ZodType<T>, value: unknown, fallback: T): T {
  const parsed = schema.safeParse(value);
  return parsed.success ? parsed.data : fallback;
}

export function toVariableDto(row: GameVariable): GameVariableDto {
  return {
    id: row.id,
    key: row.key,
    labelRu: row.labelRu,
    labelEn: row.labelEn,
    kind: row.kind,
    minValue: row.minValue,
    maxValue: row.maxValue,
    initialValue: readJson(variableValueSchema, row.initialValue, 0),
    options: readJson(z.array(choiceOptionSchema), row.options, []),
    visibleToPlayers: row.visibleToPlayers,
  };
}

export function toEndingDto(row: GameEnding): GameEndingDto {
  return {
    id: row.id,
    key: row.key,
    titleRu: row.titleRu,
    titleEn: row.titleEn,
    conditions: readJson(z.array(conditionSchema), row.conditions, []),
    isFallback: row.isFallback,
    leaningRu: row.leaningRu ?? "",
    leaningEn: row.leaningEn ?? "",
    epilogueRu: row.epilogueRu,
    epilogueEn: row.epilogueEn,
  };
}

export function toCheckDto(row: GameSceneCheck): SceneCheckDto {
  return {
    id: row.id,
    group: row.group,
    mode: row.mode,
    die: row.die,
    traitKey: row.traitKey,
    dc: row.dc,
    heroSlotId: row.heroSlotId,
    requiredTag: row.requiredTag,
    favoredSlotId: row.favoredSlotId,
    taskKey: row.taskKey,
    labelRu: row.labelRu,
    labelEn: row.labelEn,
  };
}

export function toOutcomeDto(row: GameSceneOutcome): SceneOutcomeDto {
  return {
    id: row.id,
    group: row.group,
    labelRu: row.labelRu,
    labelEn: row.labelEn,
    match: readJson(outcomeMatchSchema.nullable(), row.match, null),
    textRu: row.textRu ?? "",
    textEn: row.textEn ?? "",
    effects: readJson(z.array(effectSchema), row.effects, []),
  };
}

export function toEditorSceneDto(
  scene: GameScene & {
    tasks: GameSceneTask[];
    illustrations: GameSceneIllustration[];
    checks: GameSceneCheck[];
    outcomes: GameSceneOutcome[];
  },
): EditorSceneDto {
  return {
    id: scene.id,
    sceneKey: scene.sceneKey,
    titleRu: scene.titleRu,
    titleEn: scene.titleEn,
    order: scene.order,
    type: scene.type,
    contentRu: scene.contentRu,
    contentEn: scene.contentEn,
    hostOnlyNotes: scene.hostOnlyNotes,
    imageUrl: scene.imageUrl,
    tasks: scene.tasks.map(({ id, order, key, textRu, textEn, heroSlotId }) => ({
      id,
      order,
      key,
      textRu,
      textEn,
      heroSlotId,
    })),
    illustrations: scene.illustrations.map(({ id, order, imageUrl, labelRu, labelEn }) => ({
      id,
      order,
      imageUrl,
      labelRu,
      labelEn,
    })),
    checks: scene.checks.map(toCheckDto),
    outcomes: scene.outcomes.map(toOutcomeDto),
    isHazardous: scene.isHazardous,
    hasPersonalEndings: scene.hasPersonalEndings,
    lostRoles: scene.lostRoles,
    hiddenTable: readJson(hiddenTableSchema.nullable(), scene.hiddenTable, null),
  };
}

type VariableLike = Omit<GameVariableDto, "id">;
type EndingLike = Pick<GameEndingDto, "key" | "conditions" | "isFallback">;
type OptionalCheckField = "id" | "requiredTag" | "favoredSlotId" | "taskKey" | "labelRu" | "labelEn";
type CheckLike = Omit<SceneCheckDto, OptionalCheckField> & Partial<Pick<SceneCheckDto, OptionalCheckField>>;
type OutcomeLike = Pick<SceneOutcomeDto, "group" | "match" | "effects"> & { id?: string };

export function toVariableDefinition(variable: VariableLike): VariableDefinition {
  const isCounter = variable.kind === "COUNTER";
  return {
    key: variable.key,
    kind: variable.kind,
    minValue: isCounter ? variable.minValue : null,
    maxValue: isCounter ? variable.maxValue : null,
    initialValue: variable.initialValue,
    options: variable.kind === "CHOICE" ? variable.options : null,
  };
}

export function toEndingDefinition(ending: EndingLike, index: number): EndingDefinition {
  return { key: ending.key, order: index + 1, conditions: ending.conditions, isFallback: ending.isFallback };
}

export function toCheckDefinition(check: CheckLike, index: number): CheckDefinition {
  return { ...check, id: check.id ?? `new-check-${index}`, order: index + 1 };
}

export function toOutcomeDefinition(outcome: OutcomeLike, index: number): OutcomeDefinition {
  return {
    id: outcome.id ?? `new-outcome-${index}`,
    order: index + 1,
    group: outcome.group,
    match: outcome.match,
    effects: outcome.effects,
  };
}
