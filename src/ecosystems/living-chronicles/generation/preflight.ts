import { maxFocusHeroes } from "./focus";
import { problem } from "./import/problems";
import { MAX_CHECKS_PER_SCENE, MAX_SKILLS_PER_HERO } from "./prompt/limits";
import type { GenerationGameData, GenerationParams, ImportProblem } from "./types";

const MIN_MINUTES_PER_SCENE = 5;
/** The opening, two alternative scenes and the finale. */
const MIN_SCENES_WITH_BRANCH = 4;

/** Problems of the roles and traits block. */
export function checkSetupBlock({ heroes, traits }: GenerationGameData): ImportProblem[] {
  const problems: ImportProblem[] = [];
  if (heroes.length === 1) problems.push(problem("warning", "preflight_one_role", "", "Only one role"));
  if (traits.length === 0) problems.push(problem("warning", "preflight_no_traits", "", "No shared traits"));
  return problems;
}

/** Problems of the dice and skills block; an error means no answer could follow the prompt. */
export function checkSkillsBlock({ heroes, skills }: GenerationGameData): ImportProblem[] {
  const max = heroes.length * MAX_SKILLS_PER_HERO;
  if (heroes.length === 0 || skills.length <= max) return [];
  return [
    problem("error", "preflight_too_many_skills", "", "More skills than the roles can hold", {
      actual: skills.length,
      max,
    }),
  ];
}

/** Problems of the generation settings and add-ons; an error means no answer could follow the prompt. */
export function checkSettingsBlock(data: GenerationGameData, params: GenerationParams): ImportProblem[] {
  const problems: ImportProblem[] = [];
  const add = (severity: ImportProblem["severity"], code: string, detail: string, values?: ImportProblem["params"]) =>
    problems.push(problem(severity, code, "", detail, values));

  const heroes = data.heroes.length;
  const hasAddOn = (addOn: NonNullable<GenerationGameData["addOns"]>[number]) => data.addOns?.includes(addOn) ?? false;
  const { sceneCount, focusHeroes, durationMinutes } = params;

  if (heroes > 0) {
    // The finale has only a group task.
    const places = maxFocusHeroes(focusHeroes, heroes) * (sceneCount - 1);
    if (places < heroes) {
      add("error", "preflight_roles_without_scene", "Too few scenes to give every role a task", { heroes, places });
    }
    if (focusHeroes === "ALL" && heroes > MAX_CHECKS_PER_SCENE) {
      add("error", "preflight_scene_overloaded", "Every role in every scene needs too many checks", {
        heroes,
        max: MAX_CHECKS_PER_SCENE,
      });
    }
  }

  if (hasAddOn("PAIR_TASKS")) {
    if (heroes < 2) add("error", "preflight_pair_needs_roles", "Paired tasks need two roles");
    else if (focusHeroes === "ONE") add("error", "preflight_pair_needs_focus", "Paired tasks need two roles in one scene");
  }
  if (hasAddOn("BRANCHES") && sceneCount < MIN_SCENES_WITH_BRANCH) {
    add("error", "preflight_branch_needs_scenes", "A branch needs more scenes", { min: MIN_SCENES_WITH_BRANCH });
  }
  if (hasAddOn("PERSONAL_GOALS") && heroes === 0) {
    add("error", "preflight_goals_need_roles", "Personal goals need roles");
  }

  if (durationMinutes / sceneCount < MIN_MINUTES_PER_SCENE) {
    add("warning", "preflight_scenes_too_short", "Too little time per scene", {
      minutes: Math.floor(durationMinutes / sceneCount),
    });
  }
  return problems;
}
