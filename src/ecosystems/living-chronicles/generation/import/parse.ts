import type { z } from "zod";
import { GENERATION_FORMAT_VERSION, type ImportProblem } from "../types";
import { pairKey } from "./keys";
import type { SkeletonPatch, TextsPatch } from "./patch";
import { keyPath } from "./paths";
import { problem } from "./problems";
import { repairJson } from "./repair";
import { skeletonSchema, textsSchema } from "./schema";

type AnswerMeta = {
  repaired: boolean;
  truncated: boolean;
  problems: ImportProblem[];
};

export type ParsedAnswer = AnswerMeta &
  (
    | { status: "ok"; pass: "skeleton"; patch: SkeletonPatch }
    | { status: "ok"; pass: "texts"; patch: TextsPatch }
    /** No "version": hand the raw text to the v1 parser. */
    | { status: "v1" }
    | { status: "failed"; line?: number; fragment?: string }
  );

type Json = Record<string, unknown>;

const isObject = (value: unknown): value is Json =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function detectPass(answer: Json): "skeleton" | "texts" {
  const pass = typeof answer.pass === "string" ? answer.pass.trim().toLowerCase() : "";
  if (pass === "skeleton" || pass === "texts") return pass;
  const items = [answer.scenes, answer.endings].flatMap((list) => (Array.isArray(list) ? list : []));
  const hasTexts = items.some(
    (item) => isObject(item) && ["contentRu", "contentEn", "tasks", "epilogueRu", "epilogueEn"].some((f) => f in item),
  );
  return hasTexts ? "texts" : "skeleton";
}

/** Removes the half-written last item so that it is requested again instead of being accepted. */
function dropCutItem(answer: Json): Json {
  const lastList = Object.keys(answer)
    .reverse()
    .find((name) => Array.isArray(answer[name]) && (answer[name] as unknown[]).length > 0);
  return lastList ? { ...answer, [lastList]: (answer[lastList] as unknown[]).slice(0, -1) } : answer;
}

function lastItemKey(patch: SkeletonPatch | TextsPatch): string {
  return patch.scenes?.at(-1)?.sceneKey ?? patch.endings?.at(-1)?.key ?? "";
}

function findDuplicates(keys: string[]): string[] {
  return [...new Set(keys.filter((key, index) => keys.indexOf(key) !== index))];
}

function duplicateProblems(patch: SkeletonPatch & TextsPatch): ImportProblem[] {
  const report = (code: string, prefix: string, keys: string[]) =>
    findDuplicates(keys).map((key) =>
      problem("error", code, `${prefix}${key}`, `Key "${key}" is used twice, keys must be unique`, { key }),
    );
  return [
    ...report("variable_key_duplicate", "variables.", patch.variables?.map((item) => item.key) ?? []),
    ...report("ending_key_duplicate", "endings.", patch.endings?.map((item) => item.key) ?? []),
    ...report("scene_key_duplicate", "", patch.scenes?.map((item) => item.sceneKey) ?? []),
    ...report("tag_key_duplicate", "skillTags.", patch.skillTags?.map((item) => item.key) ?? []),
    ...report("relation_duplicate", "relations.", patch.relations?.map(pairKey) ?? []),
    ...(patch.scenes ?? []).flatMap((scene) => [
      ...report("outcome_key_duplicate", `${scene.sceneKey}.outcomes.`, scene.outcomes?.map((item) => item.key) ?? []),
      ...report("task_key_duplicate", `${scene.sceneKey}.tasks.`, scene.tasks?.map((item) => item.key) ?? []),
    ]),
  ];
}

export function parseAnswer(raw: string): ParsedAnswer {
  const json = repairJson(raw);
  if (!json.ok) {
    const { line, fragment, truncated } = json;
    const detail = `The answer is not valid JSON, line ${line}: ${fragment}`;
    return {
      status: "failed",
      repaired: false,
      truncated,
      line,
      fragment,
      problems: [problem("error", "json_invalid", "", detail, { line, fragment })],
    };
  }

  const { repaired, truncated } = json;
  let answer = json.value as Json;
  if (!isObject(answer) || answer.version === undefined) {
    return { status: "v1", repaired, truncated, problems: [] };
  }
  if (Number(answer.version) !== GENERATION_FORMAT_VERSION) {
    const detail = `"version" must be ${GENERATION_FORMAT_VERSION}`;
    return {
      status: "failed",
      repaired,
      truncated,
      problems: [problem("error", "version_unsupported", "version", detail)],
    };
  }
  if (json.cutInsideItem) answer = dropCutItem(answer);

  const pass = detectPass(answer);
  const schema: z.ZodType = pass === "skeleton" ? skeletonSchema : textsSchema;
  const result = schema.safeParse(answer);
  if (!result.success) {
    const problems = result.error.issues.map((issue) => {
      const path = keyPath(answer, issue.path);
      return problem("error", "schema_invalid", path, `${path}: ${issue.message}`);
    });
    return { status: "failed", repaired, truncated, problems };
  }

  const patch = result.data as SkeletonPatch & TextsPatch;
  const problems = duplicateProblems(patch);
  if (truncated) {
    const after = lastItemKey(patch);
    const detail = after ? `The answer is cut off after "${after}", send the rest` : "The answer is cut off";
    problems.push(problem("error", "answer_truncated", after, detail, { after }));
  }
  return { status: "ok", pass, patch, repaired, truncated, problems };
}
