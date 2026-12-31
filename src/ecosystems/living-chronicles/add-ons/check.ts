import {
  isConditionMet,
  validateGameState,
  type Condition,
  type Effect,
  type ValidationCode,
  type VariableValue,
} from "@/ecosystems/living-chronicles/game-state";
import type { GenerationLanguage, ImportProblem } from "@/ecosystems/living-chronicles/generation/types";
import type { EditorSceneDto, GameEndingDto, GameVariableDto } from "@/ecosystems/living-chronicles/types/game-state-dto";
import { problem } from "@/ecosystems/living-chronicles/generation/import/problems";
import { keepEnabledContent } from "./content";
import type { AddOn, AddOnContent } from "./types";

export const MAX_ECHOES_PER_SCENE = 2;

/** The saved game the add-on content belongs to. */
export type AddOnStory = {
  variables: GameVariableDto[];
  endings: GameEndingDto[];
  scenes: EditorSceneDto[];
  heroes: { id: string; key: string }[];
  traitKeys: string[];
  languages: GenerationLanguage[];
};

const REFERENCE_CODES: ValidationCode[] = [
  "unknown_variable",
  "add_on_non_counter",
  "effect_value_invalid",
  "condition_op_invalid",
  "condition_value_invalid",
];

type Texts = { textRu: string; textEn: string };

/** Mutually exclusive and exhaustive: exactly one of the two scenes opens for any values. */
function isEitherOr(first: Condition[], second: Condition[], variables: GameVariableDto[]): boolean {
  const used = variables.filter((item) => [...first, ...second].some((condition) => condition.variableKey === item.key));
  const domains = used.map((item): VariableValue[] => {
    if (item.kind === "FLAG") return [true, false];
    if (item.kind === "CHOICE") return item.options.map((option) => option.key);
    const [min, max] = [item.minValue ?? 0, item.maxValue ?? 0];
    return Array.from({ length: max - min + 1 }, (_, index) => min + index);
  });
  const states = domains.reduce<Record<string, VariableValue>[]>(
    (all, domain, index) => all.flatMap((state) => domain.map((value) => ({ ...state, [used[index].key]: value }))),
    [{}],
  );
  const isOpen = (conditions: Condition[], state: Record<string, VariableValue>) =>
    conditions.every((condition) => isConditionMet(condition, state[condition.variableKey]));
  return states.every((state) => isOpen(first, state) !== isOpen(second, state));
}

/** Checks the enabled add-ons against the saved game; the content of the others is ignored. */
export function checkAddOnContent(all: AddOnContent, story: AddOnStory, addOns: AddOn[]): ImportProblem[] {
  const content = keepEnabledContent(all, addOns);
  const problems: ImportProblem[] = [];
  const error = (code: string, path: string, detail: string, params?: ImportProblem["params"]) =>
    problems.push(problem("error", code, path, detail, params));

  const checkReferences = (path: string, conditions: Condition[], effects: Effect[] = []) => {
    const { errors } = validateGameState({
      level: null,
      variables: story.variables.map((item) => ({ ...item, options: item.kind === "CHOICE" ? item.options : null })),
      endings: [
        { key: "content", order: 1, conditions, isFallback: false },
        { key: "fallback", order: 2, conditions: [], isFallback: true },
      ],
      scenes: [{ key: "content", checks: [], outcomes: [{ id: "content", order: 1, group: "content", match: null, effects }] }],
      traitKeys: [],
      heroSlots: [],
      skillTags: [],
    });
    for (const issue of errors) if (REFERENCE_CODES.includes(issue.code)) error(issue.code, path, issue.message);
  };
  const checkTexts = (path: string, { textRu, textEn }: Texts) => {
    const values = { ru: textRu, en: textEn };
    for (const language of story.languages) {
      if (!values[language]) error("text_missing", path, `Text in "${language}" is missing`);
    }
  };

  const scenes = [...story.scenes].sort((a, b) => a.order - b.order);
  const contentOf = (sceneKey: string) => content.scenes.find((scene) => scene.sceneKey === sceneKey);

  for (const { sceneKey, echoes, twist, pair } of content.scenes) {
    const position = scenes.findIndex((scene) => scene.sceneKey === sceneKey);
    if (position === -1) {
      if (echoes.length > 0 || twist || pair.length > 0) error("add_on_scene_unknown", sceneKey, "The game has no such scene");
      continue;
    }
    if (echoes.length > MAX_ECHOES_PER_SCENE) {
      error("echoes_too_many", `${sceneKey}.echoes`, `At most ${MAX_ECHOES_PER_SCENE} echoes per scene`, { max: MAX_ECHOES_PER_SCENE });
    }
    echoes.forEach((echo, index) => {
      const path = `${sceneKey}.echoes.${index}`;
      if (echo.conditions.length === 0) error("add_on_conditions_missing", path, "Needs at least one condition");
      checkReferences(path, echo.conditions);
      checkTexts(path, echo);
    });
    if (twist) {
      const path = `${sceneKey}.twist`;
      checkTexts(path, twist);
      checkReferences(path, [], twist.effects);
      const traits = [twist.harderTrait, twist.easierTrait].filter((key) => key !== null);
      for (const key of traits) {
        if (!story.traitKeys.includes(key)) error("unknown_trait", path, `Unknown shared trait "${key}"`);
      }
      if (new Set(traits).size < traits.length) error("twist_same_trait", path, "harderTrait and easierTrait must differ");
      if (traits.length === 0 && twist.effects.length === 0) error("twist_changes_nothing", path, "Needs an effect or a trait");
      if (position === 0 || position === scenes.length - 1) {
        error("twist_not_in_middle", path, "The twist cannot be in the first or the last scene");
      }
    }
    if (pair.length > 0) {
      const tasks = pair.map((key) => scenes[position].tasks.find((task) => task.key === key));
      const roles = tasks.map((task) => task?.heroSlotId);
      const areRolled = pair.every((key) => scenes[position].checks.some((check) => check.taskKey === key));
      if (pair.length !== 2 || roles.some((role) => !role) || roles[0] === roles[1] || !areRolled) {
        error("pair_invalid", `${sceneKey}.pair`, "Needs two tasks of this scene for two different roles, both settled by a roll");
      }
    }
  }
  if (content.scenes.filter((scene) => scene.twist).length > 1) error("twist_too_many", "scenes", "Only one twist per game");

  scenes.forEach((scene, index) => {
    const onlyIf = contentOf(scene.sceneKey)?.onlyIf ?? [];
    if (onlyIf.length === 0) return;
    const path = `${scene.sceneKey}.onlyIf`;
    checkReferences(path, onlyIf);
    const isBranch = (position: number) => Boolean(contentOf(scenes[position]?.sceneKey)?.onlyIf.length);
    let start = index;
    while (isBranch(start - 1)) start -= 1;
    let end = index;
    while (isBranch(end + 1)) end += 1;
    if (end - start !== 1 || start === 0) {
      error("branch_not_paired", path, "Alternative scenes come in twos, one right after the other, and not at the start");
    } else if (index === start && !isEitherOr(onlyIf, contentOf(scenes[end].sceneKey)?.onlyIf ?? [], story.variables)) {
      error("branch_not_either_or", path, "For any values exactly one of the two scenes must open");
    }
  });

  const roles = content.goals.map((goal) => goal.role);
  content.goals.forEach((goal, index) => {
    const path = `goals.${goal.role || index}`;
    if (!story.heroes.some((hero) => hero.key === goal.role)) error("unknown_hero_slot", path, `Unknown role "${goal.role}"`);
    if (roles.indexOf(goal.role) !== index) error("goal_duplicate", path, "One goal per role");
    if (goal.conditions.length === 0) error("add_on_conditions_missing", path, "Needs at least one condition");
    checkReferences(path, goal.conditions);
    checkTexts(path, goal);
  });
  if (content.goals.length > 0) {
    const missing = story.heroes.filter((hero) => !roles.includes(hero.key)).map((hero) => hero.key);
    if (missing.length > 0) error("goal_missing", "goals", `No goal for: ${missing.join(", ")}`, { roles: missing.join(", ") });
  }

  content.items.forEach((item, index) => {
    const path = `items.${item.key}`;
    if (content.items.findIndex((other) => other.key === item.key) !== index) error("item_duplicate", path, "Item key is used twice");
    checkTexts(path, { textRu: item.labelRu, textEn: item.labelEn });
    const position = scenes.findIndex((scene) => scene.sceneKey === item.sceneKey);
    const isSkillTask = scenes[position]?.checks.some((check) => check.taskKey === item.taskKey && check.mode === "SKILL");
    if (!isSkillTask) error("item_task_invalid", path, "taskKey must be a task of sceneKey with a SKILL check");
    else if (position === scenes.length - 1) error("item_too_late", path, "An item found in the last scene cannot be used");
  });
  return problems;
}
