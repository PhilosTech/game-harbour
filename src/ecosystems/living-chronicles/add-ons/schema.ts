import { z } from "zod";
import {
  conditionSchema,
  effectSchema,
  stateKeySchema,
} from "@/ecosystems/living-chronicles/server/game-state-schemas";
import {
  ADD_ONS,
  EMPTY_GAME_ADD_ONS,
  EMPTY_SCENE_ADD_ONS,
  type AddOn,
  type GameAddOns,
  type SceneAddOns,
} from "./types";

const text = (max: number) => z.string().trim().max(max).default("");
const conditions = z.array(conditionSchema).max(4).default([]);
const traitKey = z.string().max(80).nullable().default(null);

const sceneAddOnsSchema = z.object({
  echoes: z
    .array(z.object({ conditions, textRu: text(1000), textEn: text(1000) }))
    .max(4)
    .default([]),
  twist: z
    .object({
      textRu: text(2000),
      textEn: text(2000),
      effects: z.array(effectSchema).max(4).default([]),
      harderTrait: traitKey,
      easierTrait: traitKey,
    })
    .nullable()
    .default(null),
  pair: z.array(stateKeySchema).max(2).default([]),
  onlyIf: conditions,
});

const gameAddOnsSchema = z.object({
  goals: z
    .array(z.object({ role: z.string().max(80), textRu: text(300), textEn: text(300), conditions }))
    .max(20)
    .default([]),
  items: z
    .array(
      z.object({
        key: stateKeySchema,
        labelRu: text(80),
        labelEn: text(80),
        sceneKey: z.string().max(80),
        taskKey: stateKeySchema,
      }),
    )
    .max(8)
    .default([]),
});

export const addOnContentSchema = gameAddOnsSchema.extend({
  scenes: z.array(sceneAddOnsSchema.extend({ sceneKey: z.string().max(80) })).max(60).default([]),
});

export const updateAddOnsSchema = z.object({
  addOns: z.array(z.enum(ADD_ONS)).max(ADD_ONS.length).optional(),
  content: addOnContentSchema.optional(),
});

export type UpdateAddOnsInput = z.infer<typeof updateAddOnsSchema>;

/** Which add-ons a game uses, from GameTemplate.generationSettings; unknown names are ignored. */
export function readAddOns(settings: unknown): AddOn[] {
  const stored =
    typeof settings === "object" && settings !== null ? (settings as Record<string, unknown>).addOns : undefined;
  return Array.isArray(stored) ? ADD_ONS.filter((addOn) => stored.includes(addOn)) : [];
}

export function readSceneAddOns(stored: unknown): SceneAddOns {
  const parsed = sceneAddOnsSchema.safeParse(stored);
  return parsed.success ? parsed.data : EMPTY_SCENE_ADD_ONS;
}

export function readGameAddOns(stored: unknown): GameAddOns {
  const parsed = gameAddOnsSchema.safeParse(stored);
  return parsed.success ? parsed.data : EMPTY_GAME_ADD_ONS;
}
