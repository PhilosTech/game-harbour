import { isEveryoneBusy } from "../focus";
import type { GameSkeleton, GameTexts, ImportProblem } from "../types";
import { heroKeyResolver, missingTexts, type ImportContext } from "./context";
import { collectTexts, findForbiddenWords } from "./forbidden-words";
import { mergeTexts } from "./merge";
import type { TextsPatch } from "./patch";
import { hasErrors, problem } from "./problems";

export const CONTENT_LENGTH = { min: 600, max: 900 };
export const EPILOGUE_LENGTH = { min: 400, max: 700 };

const GROUP_ROLES = new Set(["group", "team", "all", "группа", "команда", "все"]);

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
    const written = new Set(merged.scenes.find((s) => s.sceneKey === item.sceneKey)?.outcomes.map((o) => o.key));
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
  context: ImportContext,
  requested: RequestedTexts = {},
): { accepted: boolean; texts: GameTexts; problems: ImportProblem[] } {
  const hero = heroKeyResolver(context.data);
  const heroKeys = new Set(context.data.heroes.map((item) => item.key));
  // Models tend to name the group instead of leaving the role empty.
  const taskRole = (role: string | null) => {
    const key = role && hero(role);
    return key && !heroKeys.has(key) && GROUP_ROLES.has(key.trim().toLowerCase()) ? null : key;
  };
  const canonical: TextsPatch = {
    ...batch,
    scenes: batch.scenes?.map((scene) =>
      scene.tasks
        ? { ...scene, tasks: scene.tasks.map((task) => ({ ...task, role: taskRole(task.role) })) }
        : scene,
    ),
  };
  if (!canonical.scenes?.length && !canonical.endings?.length) {
    const empty = problem("error", "texts_empty", "", "The answer has no scenes and no endings");
    return { accepted: false, texts: current, problems: [empty] };
  }
  const merged = mergeTexts(current, canonical);
  const problems = keyProblems(canonical, merged, skeleton, requested);
  return hasErrors(problems)
    ? { accepted: false, texts: current, problems }
    : { accepted: true, texts: merged, problems };
}

function focusWarnings(texts: GameTexts, skeleton: GameSkeleton, context: ImportContext): ImportProblem[] {
  if (!isEveryoneBusy(context.params.focusHeroes)) return [];
  const byKey = new Map(texts.scenes.map((scene) => [scene.sceneKey, scene]));
  const rolesInScene = skeleton.scenes.map((scene) => {
    const written = byKey.get(scene.sceneKey);
    return written ? new Set(written.tasks.map((task) => task.role)) : null;
  });
  return skeleton.scenes.flatMap((scene, index) => {
    const current = rolesInScene[index];
    const previous = rolesInScene[index - 1];
    if (!current || !previous) return [];
    const roles = context.data.heroes
      .map((hero) => hero.key)
      .filter((key) => !current.has(key) && !previous.has(key))
      .join(", ");
    if (!roles) return [];
    const detail = `No named task two scenes in a row for: ${roles}`;
    return [problem("warning", "role_without_task", `${scene.sceneKey}.tasks`, detail, { roles })];
  });
}

export function checkTexts(texts: GameTexts, skeleton: GameSkeleton, context: ImportContext): ImportProblem[] {
  const { languages } = context.params;
  const heroKeys = new Set(context.data.heroes.map((hero) => hero.key));
  const problems: ImportProblem[] = [];

  for (const scene of texts.scenes) {
    const path = scene.sceneKey;
    problems.push(...missingTexts(scene, "content", path, languages));
    for (const language of languages) {
      const name = language === "ru" ? "contentRu" : "contentEn";
      problems.push(...lengthWarnings(scene[name], CONTENT_LENGTH, "content_length", `${path}.${name}`));
    }
    scene.tasks.forEach((task, index) => {
      problems.push(...missingTexts(task, "text", `${path}.tasks.${index}`, languages));
      if (task.role !== null && !heroKeys.has(task.role)) {
        const detail = `Unknown hero "${task.role}"`;
        problems.push(problem("error", "unknown_hero_slot", `${path}.tasks.${index}`, detail, { role: task.role }));
      }
    });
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
  return [...problems, ...focusWarnings(texts, skeleton, context), ...findForbiddenWords(located, context)];
}
