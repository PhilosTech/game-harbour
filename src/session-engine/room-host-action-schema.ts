import { z } from "zod";

const id = z.string().min(1).max(128);
const shortText = z.string().max(200);
const longText = z.string().max(20000);
const variableValue = z.union([
  z.number().int(),
  z.boolean(),
  z.string().min(1).max(64),
]);

const MAX_NOTES_PLAYERS = 50;
const MAX_NOTES_ROWS = 10;
const MAX_NOTES_COLUMNS = 100;
const MAX_NOTE_LENGTH = 500;
const MAX_HELPERS = 20;

/** Host-chosen check; the server assigns `requestId` and computes everything else. */
export const checkRequestDraftSchema = z.object({
  sceneKey: id,
  checkId: id.nullable(),
  group: id.nullable(),
  playerId: id,
  isGroupRoll: z.boolean(),
  helperPlayerIds: z.array(id).max(MAX_HELPERS),
  traitKey: id.nullable(),
  traitLabel: shortText.nullable(),
  sides: z.number().int(),
  dc: z.number().int().min(1).max(40).nullable(),
  weaknessActive: z.boolean(),
  diceOverride: z
    .object({
      bonus: z.union([z.literal(4), z.literal(8), z.null()]).optional(),
      hindrance: z.boolean().optional(),
    })
    .optional(),
  /** An item the group found, spent on this roll. */
  itemKey: id.optional(),
  rolledByHost: z.boolean(),
});

export type CheckRequestDraft = z.infer<typeof checkRequestDraftSchema>;

/** What the host decided about a task before its hero picks a way; the rest follows from the way. */
export const taskRollSetupSchema = z.object({
  playerId: id,
  isGroupRoll: z.boolean(),
  helperPlayerIds: z.array(id).max(MAX_HELPERS),
  weaknessActive: z.boolean(),
  /** A bonus die on top of what the hero gets anyway. */
  help: z.boolean(),
  hindrance: z.boolean(),
  itemKey: id.optional(),
  /** The host's language, for the trait label kept in the journal. */
  locale: z.enum(["ru", "en"]),
});

export type TaskRollSetup = z.infer<typeof taskRollSetupSchema>;

export const hostNotesSchema = z
  .record(
    id,
    z
      .array(z.array(z.string().max(MAX_NOTE_LENGTH)).max(MAX_NOTES_COLUMNS))
      .max(MAX_NOTES_ROWS),
  )
  .refine((notes) => Object.keys(notes).length <= MAX_NOTES_PLAYERS);

/** Everything a host may send over `host:action`; server-only events are not accepted. */
export const hostActionSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("session_started") }),
  z.object({ type: z.literal("session_ended") }),
  z.object({
    type: z.literal("scene_started"),
    sceneKey: id,
    sceneOrder: z.number().int(),
    text: longText,
    imageUrl: z.string().max(2048).optional(),
  }),
  z.object({ type: z.literal("scene_text_visibility"), visible: z.boolean() }),
  z.object({
    type: z.literal("scene_task_visibility"),
    taskId: id,
    text: longText,
    options: z.array(shortText).max(8).optional(),
    optionIds: z.array(id).max(8).optional(),
    heroSlotId: id.nullable().optional(),
    visible: z.boolean(),
  }),
  z.object({ type: z.literal("task_prepared"), taskId: id, setup: taskRollSetupSchema }),
  z.object({
    type: z.literal("scene_illustration_visibility"),
    illustrationId: id,
    imageUrl: z.string().max(2048),
    visible: z.boolean(),
  }),
  z.object({ type: z.literal("scene_ended"), sceneKey: id }),
  z.object({
    type: z.literal("check_requested"),
    request: checkRequestDraftSchema,
    alongside: z.boolean().optional(),
  }),
  z.object({ type: z.literal("check_cancelled"), requestId: id }),
  z.object({
    type: z.literal("outcome_applied"),
    sceneKey: id,
    outcomeId: id,
    checkEventId: id.optional(),
  }),
  z.object({ type: z.literal("event_undone"), eventId: id }),
  z.object({ type: z.literal("costly_success"), eventId: id, variableKey: id }),
  z.object({ type: z.literal("twist_applied"), sceneKey: id }),
  z.object({ type: z.literal("hidden_rolled"), sceneKey: id }),
  z.object({ type: z.literal("hidden_applied"), sceneKey: id, rowIndex: z.number().int().min(0).max(11) }),
  z.object({
    type: z.literal("variable_adjusted"),
    key: id,
    value: variableValue,
    reason: shortText.optional(),
  }),
  z.object({
    type: z.literal("narration_visibility"),
    narrationId: id,
    kind: z.enum(["transition", "ending", "personal", "alternative"]),
    textRu: longText,
    textEn: longText,
    visible: z.boolean(),
  }),
  z.object({
    type: z.literal("ending_declared"),
    endingKey: id,
    manual: z.boolean(),
  }),
  z.object({
    type: z.literal("host_preferences_updated"),
    autoShowTransition: z.boolean(),
  }),
  z.object({ type: z.literal("host_notes_updated"), notes: hostNotesSchema }),
  z.object({
    type: z.literal("group_skipped"),
    sceneKey: id,
    group: z.string().trim().min(1).max(64),
    skipped: z.boolean(),
  }),
]);

export type HostAction = z.infer<typeof hostActionSchema>;

export type ParseHostActionResult =
  | { ok: true; action: HostAction }
  | { ok: false; error: string };

export function parseHostAction(raw: unknown): ParseHostActionResult {
  const parsed = hostActionSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: "Invalid action" };
  }
  return { ok: true, action: parsed.data };
}
