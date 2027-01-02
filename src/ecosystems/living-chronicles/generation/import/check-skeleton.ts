import {
  SCALE_DIE_SIDES_BY_LEVEL,
  validateGameState,
  type ValidationIssue,
} from "@/ecosystems/living-chronicles/game-state";
import { isEveryoneBusy, maxFocusHeroes } from "../focus";
import type { GameSkeleton, ImportProblem, SkeletonScene } from "../types";
import { diceWarnings, dropExtendedParts } from "./check-dice";
import { missingTexts, type ImportContext } from "./context";
import { collectTexts, findForbiddenWords, type LocatedText } from "./forbidden-words";
import { pairKey } from "./keys";
import { normalizeSkeleton } from "./normalize";
import { problem } from "./problems";
import { taskProblems } from "./check-tasks";
import { findUnreachableEndings, outcomeGroups } from "./reachability";
import { templatePathToKeys, toGameStateTemplate } from "./template";

function validatorProblems(skeleton: GameSkeleton, context: ImportContext): ImportProblem[] {
  const result = validateGameState(toGameStateTemplate(skeleton, context.params, context.data));
  const path = (issue: ValidationIssue) => templatePathToKeys(skeleton, context.data, issue);
  // Unknown roles of a pair are reported by referenceProblems; only a doubled role is left for the validator.
  const errors = result.errors.filter((issue) => {
    const found = /^relations\[(\d+)\]$/.exec(issue.path);
    const relation = found ? skeleton.relations[Number(found[1])] : null;
    return issue.code !== "relation_invalid" || !relation || relation.roleA === relation.roleB;
  });
  return [
    ...errors.map((issue) => problem("error", issue.code, path(issue), issue.message)),
    ...result.warnings.map((issue) => problem("warning", issue.code, path(issue), issue.message)),
  ];
}

/** Every check needs an outcome for each result it can produce. */
function coverageProblems(scene: SkeletonScene, context: ImportContext): ImportProblem[] {
  const scaleDie = SCALE_DIE_SIDES_BY_LEVEL[context.params.level];
  return scene.checks.flatMap((check) => {
    const matches = scene.outcomes.filter((outcome) => outcome.group === check.group).map((outcome) => outcome.match);
    const path = `${scene.sceneKey}.checks.${check.group}`;
    if (check.mode === "SKILL") {
      const missing = (["success", "failure"] as const).filter(
        (result) => !matches.some((match) => match && "result" in match && match.result === result),
      );
      return missing.map((result) =>
        problem("error", "skill_result_missing", path, `No outcome for "${result}" in group "${check.group}"`, { result }),
      );
    }
    // A wrong die is reported by the validator; its faces cannot be judged.
    if (check.die !== scaleDie) return [];
    const faces = Array.from({ length: check.die }, (_, index) => index + 1).filter(
      (face) => !matches.some((match) => match && "min" in match && face >= match.min && face <= match.max),
    );
    if (faces.length === 0) return [];
    const list = faces.join(", ");
    return [problem("error", "scale_ranges_gap", path, `No outcome for die faces ${list}`, { faces: list })];
  });
}

function textProblems(skeleton: GameSkeleton, context: ImportContext): ImportProblem[] {
  const { languages } = context.params;
  return [
    ...skeleton.skillTags.flatMap((skill) => missingTexts(skill, "label", `skillTags.${skill.key}`, languages)),
    ...skeleton.variables.flatMap((variable) => [
      ...missingTexts(variable, "label", `variables.${variable.key}`, languages),
      ...(variable.options ?? []).flatMap((option) =>
        missingTexts(option, "label", `variables.${variable.key}.options.${option.key}`, languages),
      ),
    ]),
    ...skeleton.endings.flatMap((ending) => missingTexts(ending, "title", `endings.${ending.key}`, languages)),
    ...skeleton.scenes.flatMap((scene) => [
      // The console falls back to the scene number, so a missing title does not block saving.
      ...missingTexts(scene, "title", scene.sceneKey, languages).map((item) => ({ ...item, severity: "warning" as const })),
      ...missingTexts(scene, "summary", scene.sceneKey, languages),
      ...scene.hiddenTable.flatMap((row) =>
        missingTexts(row, "text", `${scene.sceneKey}.hiddenTable.${row.min}-${row.max}`, languages),
      ),
      ...scene.checks.flatMap((check) =>
        missingTexts(check, "label", `${scene.sceneKey}.checks.${check.group}`, languages),
      ),
      ...scene.outcomes.flatMap((outcome) =>
        missingTexts(outcome, "label", `${scene.sceneKey}.outcomes.${outcome.key}`, languages),
      ),
      ...scene.illustrations.flatMap((item, index) =>
        missingTexts(item, "label", `${scene.sceneKey}.illustrations.${index}`, languages),
      ),
    ]),
  ];
}

function designWarnings(skeleton: GameSkeleton): ImportProblem[] {
  const conditionKeys = new Set(skeleton.endings.flatMap((ending) => ending.conditions.map((c) => c.variableKey)));

  const unused = skeleton.variables
    .filter((variable) => !conditionKeys.has(variable.key))
    .map((variable) =>
      problem("warning", "variable_unused", `variables.${variable.key}`, `No ending condition uses "${variable.key}"`),
    );

  const unreachable = findUnreachableEndings(skeleton).map(({ endingKey, variableKey }) =>
    problem(
      "warning",
      "ending_unreachable",
      `endings.${endingKey}`,
      `Ending "${endingKey}" looks unreachable: outcomes cannot satisfy "${variableKey}"`,
      { ending: endingKey, variable: variableKey },
    ),
  );

  const weakFinals = skeleton.scenes
    .slice(-2)
    .filter(
      (scene) =>
        !outcomeGroups(scene).some((group) =>
          group.some((outcome) => outcome.effects.some((effect) => conditionKeys.has(effect.variableKey))),
        ),
    )
    .map((scene) =>
      problem(
        "warning",
        "final_scene_no_impact",
        scene.sceneKey,
        "A final scene needs an outcome group that changes a variable used by the endings",
      ),
    );

  return [...unused, ...unreachable, ...weakFinals];
}

function focusWarnings(skeleton: GameSkeleton, context: ImportContext): ImportProblem[] {
  const heroKeys = context.data.heroes.map((hero) => hero.key);
  const max = maxFocusHeroes(context.params.focusHeroes, heroKeys.length);
  const crowded = skeleton.scenes
    .filter((scene) => scene.focusRoles.length > max)
    .map((scene) => {
      const actual = scene.focusRoles.length;
      const detail = `At most ${max} roles in focus, got ${actual}: keep only those the scene needs`;
      return problem("warning", "too_many_in_focus", scene.sceneKey, detail, { max, actual });
    });

  if (isEveryoneBusy(context.params.focusHeroes)) {
    const rolesOf = (scene: SkeletonScene) => new Set(scene.tasks.map((task) => task.role));
    // Scenes with only a group task, like the finale, keep everyone busy.
    const named = skeleton.scenes.filter((scene) => scene.tasks.some((task) => task.role !== null));
    named.slice(1).forEach((scene, index) => {
      const busy = new Set([...rolesOf(named[index]), ...rolesOf(scene)]);
      const roles = heroKeys.filter((key) => !busy.has(key)).join(", ");
      if (!roles) return;
      const detail = `No named task two scenes in a row for: ${roles}`;
      crowded.push(problem("warning", "role_without_task", `${scene.sceneKey}.tasks`, detail, { roles }));
    });
  }

  const used = new Set(skeleton.scenes.flatMap((scene) => scene.focusRoles));
  const idle = heroKeys.filter((key) => !used.has(key));
  if (idle.length === 0 || max * skeleton.scenes.length < heroKeys.length) return crowded;
  const roles = idle.join(", ");
  return [...crowded, problem("warning", "role_never_in_focus", "scenes", `Never in focus: ${roles}`, { roles })];
}

function referenceProblems(skeleton: GameSkeleton, context: ImportContext): ImportProblem[] {
  const heroKeys = new Set(context.data.heroes.map((hero) => hero.key));
  const unknown = (roles: string[], path: string) =>
    roles
      .filter((role) => !heroKeys.has(role))
      .map((role) => problem("error", "unknown_hero_slot", path, `Unknown hero "${role}"`, { role }));
  return [
    ...skeleton.scenes.flatMap((scene) => unknown(scene.focusRoles, `${scene.sceneKey}.focusRoles`)),
    ...skeleton.heroTags.flatMap((item) => unknown([item.role], `heroTags.${item.role}`)),
    ...skeleton.relations.flatMap((item) => unknown([item.roleA, item.roleB], `relations.${pairKey(item)}`)),
  ];
}

function countProblems(skeleton: GameSkeleton, context: ImportContext): ImportProblem[] {
  const problems: ImportProblem[] = [];
  const { endingCount } = context.params;
  const actual = skeleton.endings.length;
  if (actual !== endingCount) {
    const detail = `Expected ${endingCount} endings including the fallback, got ${actual}`;
    problems.push(problem("error", "ending_count_mismatch", "endings", detail, { expected: endingCount, actual }));
  }
  if (skeleton.scenes.length === 0) {
    problems.push(problem("error", "scenes_empty", "scenes", "The skeleton has no scenes"));
  }
  const soft = [
    { code: "scene_count_mismatch", path: "scenes", expected: context.params.sceneCount, actual: skeleton.scenes.length },
    { code: "variable_count_mismatch", path: "variables", expected: context.params.variableCount, actual: skeleton.variables.length },
  ];
  for (const { code, path, expected, actual: got } of soft) {
    if (got > 0 && got !== expected) {
      problems.push(problem("warning", code, path, `Expected ${expected} ${path}, got ${got}`, { expected, actual: got }));
    }
  }
  return problems;
}

function skeletonTexts(skeleton: GameSkeleton): LocatedText[] {
  return [
    { path: "masterNotes", text: skeleton.masterNotes },
    ...skeleton.variables.flatMap((item) => collectTexts(item, `variables.${item.key}`)),
    ...skeleton.endings.flatMap((item) => collectTexts(item, `endings.${item.key}`)),
    ...skeleton.scenes.flatMap((item) => collectTexts(item, item.sceneKey)),
    ...skeleton.skillTags.flatMap((item) => collectTexts(item, `skillTags.${item.key}`)),
    ...skeleton.relations.flatMap((item) => collectTexts(item, `relations.${pairKey(item)}`)),
  ];
}

/** Returns the skeleton with silent fixes applied; that is the one to keep in the draft. */
export function checkSkeleton(input: GameSkeleton, context: ImportContext) {
  const { skeleton, dropped } = dropExtendedParts(normalizeSkeleton(input, context.data), context.params.level);
  const problems = [
    ...dropped,
    ...validatorProblems(skeleton, context),
    ...countProblems(skeleton, context),
    ...skeleton.scenes.flatMap((scene) => coverageProblems(scene, context)),
    ...referenceProblems(skeleton, context),
    ...skeleton.scenes.flatMap((scene) => taskProblems(scene, context)),
    ...textProblems(skeleton, context),
    ...designWarnings(skeleton),
    ...focusWarnings(skeleton, context),
    ...diceWarnings(skeleton, context),
    ...findForbiddenWords(skeletonTexts(skeleton), context),
  ];
  return { skeleton, problems };
}
