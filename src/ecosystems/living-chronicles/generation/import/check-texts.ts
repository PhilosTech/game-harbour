import type { GameSkeleton, GameTexts, ImportProblem } from "../types";
import { missingTexts, type ImportContext } from "./context";
import { collectTexts, findForbiddenWords } from "./forbidden-words";
import { mergeTexts } from "./merge";
import type { TextsPatch } from "./patch";
import { hasErrors, problem } from "./problems";

export const CONTENT_LENGTH = { min: 600, max: 900 };
export const EPILOGUE_LENGTH = { min: 400, max: 700 };

/** Keys requested from the AI in this batch; omit for a fix answer. */
export type RequestedTexts = { sceneKeys?: string[]; endingKeys?: string[] };

function lengthWarnings(
  text: string,
  limits: { min: number; max: number },
  code: string,
  path: string,
): ImportProblem[] {
  const length = text.length;
  if (length === 0 || (length >= limits.min && length <= limits.max)) return [];
  const detail = `Length is ${length}, expected ${limits.min}-${limits.max} characters`;
  return [problem("warning", code, path, detail, { length, ...limits })];
}

/** Keys that do not belong to the skeleton, or that the batch had to contain and does not. */
function keyProblems(
  batch: TextsPatch,
  merged: GameTexts,
  skeleton: GameSkeleton,
  requested: RequestedTexts,
): ImportProblem[] {
  const problems: ImportProblem[] = [];
  const unknown = (code: string, path: string, key: string) =>
    problems.push(problem("error", code, path, `"${key}" is not in the skeleton`, { key }));
  const missing = (code: string, path: string, key: string) =>
    problems.push(problem("error", code, path, `Texts for "${key}" are missing`, { key }));

  const scenes = new Map(skeleton.scenes.map((scene) => [scene.sceneKey, scene]));
  const endingKeys = new Set(skeleton.endings.map((ending) => ending.key));

  for (const item of batch.scenes ?? []) {
    const scene = scenes.get(item.sceneKey);
    if (!scene) {
      unknown("text_scene_unknown", item.sceneKey, item.sceneKey);
      continue;
    }
    const expected = new Set(scene.outcomes.map((outcome) => outcome.key));
    for (const { key } of item.outcomes ?? []) {
      if (!expected.has(key)) unknown("text_outcome_unknown", `${item.sceneKey}.outcomes.${key}`, key);
    }
    const mergedScene = merged.scenes.find((s) => s.sceneKey === item.sceneKey);
    const taskKeys = new Set(scene.tasks.map((task) => task.key));
    for (const { key } of item.tasks ?? []) {
      if (!taskKeys.has(key)) unknown("text_task_unknown", `${item.sceneKey}.tasks.${key}`, key);
    }
    const writtenTasks = new Set(mergedScene?.tasks.map((task) => task.key));
    for (const key of taskKeys) {
      if (!writtenTasks.has(key)) missing("text_task_missing", `${item.sceneKey}.tasks.${key}`, key);
    }
    const written = new Set(mergedScene?.outcomes.map((o) => o.key));
    for (const key of expected) {
      if (!written.has(key)) missing("text_outcome_missing", `${item.sceneKey}.outcomes.${key}`, key);
    }
  }
  for (const { key } of batch.endings ?? []) {
    if (!endingKeys.has(key)) unknown("text_ending_unknown", `endings.${key}`, key);
  }

  const inBatch = new Set(batch.scenes?.map((scene) => scene.sceneKey));
  for (const key of requested.sceneKeys ?? []) {
    if (!inBatch.has(key)) missing("text_scene_missing", key, key);
  }
  const endingsInBatch = new Set(batch.endings?.map((ending) => ending.key));
  for (const key of requested.endingKeys ?? []) {
    if (!endingsInBatch.has(key)) missing("text_ending_missing", `endings.${key}`, key);
  }
  return problems;
}

/**
 * Adds a batch or a fix answer to the collected texts. A batch with wrong keys is rejected whole;
 * other problems come from checkTexts on the result.
 */
export function applyTextsBatch(
  current: GameTexts,
  batch: TextsPatch,
  skeleton: GameSkeleton,
  requested: RequestedTexts = {},
): { accepted: boolean; texts: GameTexts; problems: ImportProblem[] } {
  if (!batch.scenes?.length && !batch.endings?.length) {
    const empty = problem("error", "texts_empty", "", "The answer has no scenes and no endings");
    return { accepted: false, texts: current, problems: [empty] };
  }
  const merged = mergeTexts(current, batch);
  const problems = keyProblems(batch, merged, skeleton, requested);
  return hasErrors(problems)
    ? { accepted: false, texts: current, problems }
    : { accepted: true, texts: merged, problems };
}

export function checkTexts(texts: GameTexts, context: ImportContext): ImportProblem[] {
  const { languages } = context.params;
  const problems: ImportProblem[] = [];

  for (const scene of texts.scenes) {
    const path = scene.sceneKey;
    problems.push(...missingTexts(scene, "content", path, languages));
    for (const language of languages) {
      const name = language === "ru" ? "contentRu" : "contentEn";
      problems.push(...lengthWarnings(scene[name], CONTENT_LENGTH, "content_length", `${path}.${name}`));
    }
    for (const task of scene.tasks) {
      problems.push(...missingTexts(task, "text", `${path}.tasks.${task.key}`, languages));
    }
    for (const outcome of scene.outcomes) {
      problems.push(...missingTexts(outcome, "text", `${path}.outcomes.${outcome.key}`, languages));
    }
  }

  for (const ending of texts.endings) {
    const path = `endings.${ending.key}`;
    problems.push(...missingTexts(ending, "leaning", path, languages));
    problems.push(...missingTexts(ending, "epilogue", path, languages));
    for (const language of languages) {
      const name = language === "ru" ? "epilogueRu" : "epilogueEn";
      problems.push(...lengthWarnings(ending[name], EPILOGUE_LENGTH, "epilogue_length", `${path}.${name}`));
    }
  }

  const located = [
    ...texts.scenes.flatMap((scene) => collectTexts(scene, scene.sceneKey)),
    ...texts.endings.flatMap((ending) => collectTexts(ending, `endings.${ending.key}`)),
  ];
  return [...problems, ...findForbiddenWords(located, context)];
}
