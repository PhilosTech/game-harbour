import { z } from "zod";
import { VARIABLE_KEY_PATTERN } from "@/ecosystems/living-chronicles/game-state";

const MAX_KEY_LENGTH = 48;

/** Latin snake_case; shared by variables, options, endings and outcome groups. */
export const stateKeySchema = z.string().trim().max(MAX_KEY_LENGTH).regex(VARIABLE_KEY_PATTERN, "INVALID_KEY");

const shortText = (max: number) => z.string().trim().max(max);

export const variableValueSchema = z.union([z.number().int(), z.boolean(), z.string().max(MAX_KEY_LENGTH)]);

export const choiceOptionSchema = z.object({
  key: stateKeySchema,
  labelRu: shortText(80),
  labelEn: shortText(80),
});

export const effectSchema = z.discriminatedUnion("op", [
  z.object({ variableKey: z.string(), op: z.literal("add"), value: z.number().int() }),
  z.object({ variableKey: z.string(), op: z.literal("set"), value: variableValueSchema }),
]);

export const conditionSchema = z.object({
  variableKey: z.string(),
  op: z.enum(["eq", "neq", "gte", "lte", "gt", "lt"]),
  value: variableValueSchema,
});

export const outcomeMatchSchema = z.union([
  z.object({ result: z.enum(["success", "failure"]) }),
  z.object({ min: z.number().int(), max: z.number().int() }),
]);

export const diceConfigSchema = z.object({
  help: z.boolean(),
  hindrance: z.boolean(),
  strongBonus: z.boolean(),
  hiddenEvent: z.boolean(),
});

export const hiddenTableSchema = z
  .array(
    z.object({
      min: z.number().int(),
      max: z.number().int(),
      textRu: shortText(2000),
      textEn: shortText(2000),
      effects: z.array(effectSchema).max(1),
    }),
  )
  .max(12);

const hasLabel = (item: { labelRu: string; labelEn: string }) => Boolean(item.labelRu || item.labelEn);
const rowId = z.string().max(64).optional();

const variableInputSchema = z
  .object({
    id: rowId,
    key: stateKeySchema,
    labelRu: shortText(80),
    labelEn: shortText(80),
    kind: z.enum(["COUNTER", "FLAG", "CHOICE"]),
    minValue: z.number().int().min(-99).max(99).nullable(),
    maxValue: z.number().int().min(-99).max(99).nullable(),
    initialValue: variableValueSchema,
    options: z.array(choiceOptionSchema).max(12).default([]),
    visibleToPlayers: z.boolean(),
  })
  .refine(hasLabel, { message: "LABEL_REQUIRED" });

const endingInputSchema = z
  .object({
    id: rowId,
    key: stateKeySchema,
    titleRu: shortText(120),
    titleEn: shortText(120),
    conditions: z.array(conditionSchema).max(12),
    isFallback: z.boolean(),
    leaningRu: shortText(2000),
    leaningEn: shortText(2000),
    epilogueRu: shortText(5000),
    epilogueEn: shortText(5000),
  })
  .refine((ending) => Boolean(ending.titleRu || ending.titleEn), { message: "TITLE_REQUIRED" });

export const gameStateInputSchema = z.object({
  variables: z.array(variableInputSchema).max(12),
  endings: z.array(endingInputSchema).max(8),
});

export const sceneCheckInputSchema = z.object({
  id: rowId,
  group: stateKeySchema,
  mode: z.enum(["SKILL", "SCALE"]),
  die: z.number().int(),
  traitKey: z.string().max(80).nullable(),
  dc: z.number().int().nullable(),
  heroSlotId: z.string().max(64).nullable(),
  // Omitted = null.
  requiredTag: z.string().max(MAX_KEY_LENGTH).nullable().optional(),
  favoredSlotId: z.string().max(64).nullable().optional(),
  taskKey: stateKeySchema.nullable().optional(),
  labelRu: shortText(160).optional(),
  labelEn: shortText(160).optional(),
});

export const sceneOutcomeInputSchema = z
  .object({
    id: rowId,
    group: stateKeySchema,
    labelRu: shortText(120),
    labelEn: shortText(120),
    match: outcomeMatchSchema.nullable(),
    textRu: shortText(3000),
    textEn: shortText(3000),
    effects: z.array(effectSchema).max(12),
  })
  .refine(hasLabel, { message: "LABEL_REQUIRED" });

const skillTagInputSchema = z
  .object({
    id: rowId,
    key: stateKeySchema,
    labelRu: shortText(80),
    labelEn: shortText(80),
  })
  .refine(hasLabel, { message: "LABEL_REQUIRED" });

const heroTagsInputSchema = z.object({
  slotId: z.string().max(64),
  tags: z.array(z.string().max(MAX_KEY_LENGTH)).max(16),
});

const relationInputSchema = z.object({
  slotAId: z.string().max(64),
  slotBId: z.string().max(64),
  kind: z.enum(["CONFLICT", "BOND"]),
  noteRu: shortText(500),
  noteEn: shortText(500),
});

/** The whole dice section of the editor; lists replace what is stored. */
export const gameDiceInputSchema = z.object({
  diceConfig: diceConfigSchema.nullable(),
  skills: z.array(skillTagInputSchema).max(16),
  heroTags: z.array(heroTagsInputSchema).max(24),
  relations: z.array(relationInputSchema).max(48),
});

export type GameDiceInput = z.infer<typeof gameDiceInputSchema>;
export type GameStateInput = z.infer<typeof gameStateInputSchema>;
export type SceneCheckInput = z.infer<typeof sceneCheckInputSchema>;
export type SceneOutcomeInput = z.infer<typeof sceneOutcomeInputSchema>;
