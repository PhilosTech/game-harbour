import {
  applyEffects,
  computeCheck,
  HIDDEN_DIE_SIDES,
  initialVariables,
  matchOutcome,
  resolveFinalEnding,
  SKILL_DIE_SIDES,
  STRENGTH_TRAIT_PREFIX,
  waysOfTask,
  type GameStateTemplate,
  type OutcomeDefinition,
  type VariableValues,
} from "@/ecosystems/living-chronicles/game-state";
import type { GameSkeleton, ImportProblem } from "../types";
import type { ImportContext } from "./context";
import { problem } from "./problems";
import { toGameStateTemplate } from "./template";

const GAMES = 1500;
/** An ending the group steers towards should come up at least this often. */
const MIN_ENDING_SHARE = 0.3;
const MIN_FALLBACK_SHARE = 0.05;
const MAX_EXHAUSTED_SHARE = 0.4;

type Scene = GameStateTemplate["scenes"][number];
type Rng = () => number;

/** Fixed seed: the same skeleton always gets the same warnings. */
function createRng(seed: number): Rng {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

const roll = (rng: Rng, sides: number) => Math.floor(rng() * sides) + 1;

/** A typical table: the right hero rolls, someone helps every other time. */
function rollOutcome(scene: Scene, check: Scene["checks"][number], outcomes: OutcomeDefinition[], rng: Rng) {
  const natural = roll(rng, check.die);
  if (check.mode === "SCALE") return matchOutcome(outcomes, { group: check.group, success: null, natural });
  const isStrength = check.traitKey?.startsWith(STRENGTH_TRAIT_PREFIX) ?? false;
  const hasBonus = isStrength || check.favoredSlotId != null || rng() < 0.5;
  const { success } = computeCheck({
    mode: "SKILL",
    sides: SKILL_DIE_SIDES,
    natural,
    traitValue: isStrength ? 0 : roll(rng, 4) - 1,
    helperCount: 0,
    weaknessActive: false,
    weaknessValue: 0,
    dc: check.dc,
    bonusRoll: hasBonus ? roll(rng, isStrength ? 8 : 4) : 0,
    hindranceRoll: scene.isHazardous ? roll(rng, 6) : 0,
  });
  return matchOutcome(outcomes, { group: check.group, success, natural });
}

function groupsOf(scene: Scene): OutcomeDefinition[][] {
  const groups = new Map<string, OutcomeDefinition[]>();
  for (const outcome of scene.outcomes) groups.set(outcome.group, [...(groups.get(outcome.group) ?? []), outcome]);
  return [...groups.values()];
}

/** The table does each task one way, so the other ways never happen in that game. */
function chooseWays(scene: Scene, rng: Rng): (group: string) => boolean {
  const picked = new Map<string, string>();
  for (const { taskKey } of scene.checks) {
    if (!taskKey || picked.has(taskKey)) continue;
    const ways = waysOfTask(scene.checks, taskKey);
    picked.set(taskKey, ways[Math.floor(rng() * ways.length)].group);
  }
  return (group) => {
    const taskKey = scene.checks.find((check) => check.group === group)?.taskKey;
    return !taskKey || picked.get(taskKey) === group;
  };
}

/** The last decision of the group, played once per option in every game. */
function splitFinale(template: GameStateTemplate) {
  const last = template.scenes.at(-1);
  const decisions = last ? groupsOf(last).filter((group) => group.every((outcome) => outcome.match === null)) : [];
  return decisions.at(-1) ?? [];
}

export function simulateGames(template: GameStateTemplate, games = GAMES) {
  const rng = createRng(1);
  const finale = splitFinale(template);
  const branches = finale.length > 0 ? finale : [null];
  /** option id ("" without a final decision) -> ending key -> games */
  const endings = new Map(branches.map((option) => [option?.id ?? "", new Map<string, number>()]));
  const finals: VariableValues[] = [];

  for (let game = 0; game < games; game += 1) {
    let values = initialVariables(template.variables);
    const apply = (effects: OutcomeDefinition["effects"]) => {
      values = applyEffects(values, effects, template.variables).values;
    };
    for (const scene of template.scenes) {
      if (scene.hiddenTable) {
        const face = roll(rng, HIDDEN_DIE_SIDES);
        apply(scene.hiddenTable.find((row) => face >= row.min && face <= row.max)?.effects ?? []);
      }
      const chosen = chooseWays(scene, rng);
      for (const group of groupsOf(scene)) {
        if (!chosen(group[0].group)) continue;
        if (finale.includes(group[0])) continue;
        const check = scene.checks.find((item) => item.group === group[0].group);
        const outcome = check ? rollOutcome(scene, check, scene.outcomes, rng) : group[Math.floor(rng() * group.length)];
        apply(outcome?.effects ?? []);
      }
    }
    for (const option of branches) {
      const result = option ? applyEffects(values, option.effects, template.variables).values : values;
      finals.push(result);
      const counts = endings.get(option?.id ?? "")!;
      const key = resolveFinalEnding(template.endings, result)?.key;
      if (key) counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  return { endings, finals, games };
}

const percent = (share: number) => Math.round(share * 100);

/** Plays the skeleton many times; only for a skeleton without errors. */
export function balanceWarnings(skeleton: GameSkeleton, { params, data }: ImportContext): ImportProblem[] {
  const template = toGameStateTemplate(skeleton, params, data);
  const { endings, finals, games } = simulateGames(template);
  const options = [...endings.values()];

  const rare = template.endings.flatMap(({ key, isFallback }) => {
    const best = Math.max(...options.map((counts) => (counts.get(key) ?? 0) / games));
    if (best >= (isFallback ? MIN_FALLBACK_SHARE : MIN_ENDING_SHARE)) return [];
    const share = percent(best);
    const detail = `Even when the group's last decision aims at it, this ending comes up in only ${share}% of simulated games: soften its conditions or the losses that block it`;
    return [problem("warning", "ending_rare", `endings.${key}`, detail, { share })];
  });

  const favourites = options.map((counts) => [...counts].sort((a, b) => b[1] - a[1])[0]?.[0]);
  const last = skeleton.scenes.at(-1);
  const isIgnored = options.length > 1 && last && favourites.every((key) => key === favourites[0]);
  const ignored = isIgnored
    ? [
        problem(
          "warning",
          "final_choice_ignored",
          last.sceneKey,
          `Whatever the group decides at the end, the usual ending is "${favourites[0]}": each option must lead to its own ending`,
          { ending: favourites[0] ?? "" },
        ),
      ]
    : [];

  const variables = skeleton.variables.flatMap((variable) => {
    const path = `variables.${variable.key}`;
    const values = finals.map((item) => item[variable.key]);
    if (values.every((value) => value === values[0])) {
      const detail = `It ends as ${JSON.stringify(values[0])} in every simulated game, so it decides nothing`;
      return [problem("warning", "variable_constant", path, detail, { value: String(values[0]) })];
    }
    if (variable.kind !== "COUNTER" || variable.min === null || variable.initial === variable.min) return [];
    const share = values.filter((value) => value === variable.min).length / values.length;
    if (share < MAX_EXHAUSTED_SHARE) return [];
    const detail = `It runs out in ${percent(share)}% of simulated games: raise the initial value or reduce the losses`;
    return [problem("warning", "counter_exhausted", path, detail, { share: percent(share) })];
  });

  return [...rare, ...ignored, ...variables];
}
