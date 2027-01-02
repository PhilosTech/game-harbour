import { SceneType } from "@prisma/client";
import { z } from "zod";
import { normalizeKey } from "./keys";

const toText = (value: unknown) => (value === null ? "" : typeof value === "number" ? String(value) : value);
const text = z.preprocess(toText, z.string().trim());
const key = z.preprocess(toText, z.string().transform(normalizeKey).pipe(z.string().min(1)));
const nullableKey = z.preprocess(
  (value) => (typeof value === "string" && !value.trim() ? null : value),
  key.nullable(),
);

const toScalar = (value: unknown) => {
  if (typeof value !== "string") return value;
  const trimmed = value.trim();
  if (/^[+-]?\d+$/.test(trimmed)) return Number(trimmed);
  const lower = trimmed.toLowerCase();
  if (lower === "true" || lower === "false") return lower === "true";
  return normalizeKey(trimmed);
};
const value = z.preprocess(toScalar, z.union([z.number(), z.boolean(), z.string()]));
const integer = z.preprocess(toScalar, z.number());
const nullableInteger = z.preprocess(
  (input) => (input === "" || input === null ? null : toScalar(input)),
  z.number().nullable(),
);
const bool = z.preprocess(toScalar, z.boolean());
const die = z.preprocess(
  (input) => toScalar(typeof input === "string" ? input.trim().replace(/^d/i, "") : input),
  z.number(),
);

const upper = (input: unknown) => (typeof input === "string" ? input.trim().toUpperCase() : input);
const lower = (input: unknown) => (typeof input === "string" ? input.trim().toLowerCase() : input);

const list = <T extends z.ZodType>(item: T) => z.preprocess((input) => (input === null ? [] : input), z.array(item));

const option = z.object({ key, labelRu: text.default(""), labelEn: text.default("") });

const variable = z.object({
  key,
  kind: z.preprocess(upper, z.enum(["COUNTER", "FLAG", "CHOICE"])).optional(),
  labelRu: text.optional(),
  labelEn: text.optional(),
  min: nullableInteger.optional(),
  max: nullableInteger.optional(),
  initial: value.optional(),
  options: list(option).optional(),
  visibleToPlayers: bool.optional(),
});

const condition = z.object({
  variableKey: key,
  op: z.preprocess(lower, z.enum(["eq", "neq", "gte", "lte", "gt", "lt"])),
  value,
});

const ending = z.object({
  key,
  titleRu: text.optional(),
  titleEn: text.optional(),
  priority: integer.optional(),
  conditions: list(condition).optional(),
  isFallback: bool.optional(),
});

const effect = z.discriminatedUnion("op", [
  z.object({ variableKey: key, op: z.literal("add"), value: integer }),
  z.object({ variableKey: key, op: z.literal("set"), value }),
]);

const match = z.union([
  z.object({ result: z.preprocess(lower, z.enum(["success", "failure"])) }),
  z.object({ min: integer, max: integer }),
]);

const task = z.object({ key, role: nullableKey.default(null) });

const check = z.object({
  group: key,
  task: key,
  labelRu: text.default(""),
  labelEn: text.default(""),
  mode: z.preprocess(upper, z.enum(["SKILL", "SCALE"])),
  die,
  trait: nullableKey.default(null),
  dc: nullableInteger.default(null),
  requiredTag: nullableKey.default(null),
  favoredRole: nullableKey.default(null),
});

const hiddenRow = z.object({
  min: integer,
  max: integer,
  textRu: text.default(""),
  textEn: text.default(""),
  effects: list(effect).default([]),
});

const skillTag = z.object({ key, labelRu: text.default(""), labelEn: text.default("") });

const heroTags = z.object({ role: key, tags: list(key).default([]) });

const relation = z.object({
  roleA: key,
  roleB: key,
  kind: z.preprocess(upper, z.enum(["CONFLICT", "BOND"])),
  noteRu: text.default(""),
  noteEn: text.default(""),
});

const outcome = z.object({
  key,
  group: key,
  labelRu: text.default(""),
  labelEn: text.default(""),
  match: match.nullable().default(null),
  effects: list(effect).default([]),
});

const scene = z.object({
  sceneKey: key,
  type: z.preprocess(upper, z.enum(SceneType)).optional(),
  titleRu: text.optional(),
  titleEn: text.optional(),
  summaryRu: text.optional(),
  summaryEn: text.optional(),
  focusRoles: list(key).optional(),
  tasks: list(task).optional(),
  checks: list(check).optional(),
  outcomes: list(outcome).optional(),
  illustrations: list(z.object({ labelRu: text.default(""), labelEn: text.default("") })).optional(),
  isHazardous: bool.optional(),
  hasPersonalEndings: bool.optional(),
  hiddenTable: list(hiddenRow).optional(),
});

export const skeletonSchema = z.object({
  masterNotes: text.optional(),
  variables: list(variable).optional(),
  endings: list(ending).optional(),
  scenes: list(scene).optional(),
  skillTags: list(skillTag).optional(),
  heroTags: list(heroTags).optional(),
  relations: list(relation).optional(),
});

const sceneTexts = z.object({
  sceneKey: key,
  contentRu: text.optional(),
  contentEn: text.optional(),
  hostOnlyNotes: text.optional(),
  tasks: list(
    z.object({ key, textRu: text.default(""), textEn: text.default("") }),
  ).optional(),
  outcomes: list(z.object({ key, textRu: text.default(""), textEn: text.default("") })).optional(),
});

const endingTexts = z.object({
  key,
  leaningRu: text.optional(),
  leaningEn: text.optional(),
  epilogueRu: text.optional(),
  epilogueEn: text.optional(),
});

export const textsSchema = z.object({
  scenes: list(sceneTexts).optional(),
  endings: list(endingTexts).optional(),
});
