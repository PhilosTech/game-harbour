import {
  applyEffects,
  computeCheck,
  HIDDEN_DIE_SIDES,
  initialVariables,
  matchOutcome,
  resolveDiceConfig,
  resolveFinalEnding,
  SKILL_DIE_SIDES,
  STAND_IN_BONUS,
  STRENGTH_TRAIT_PREFIX,
  waysOfTask,
  type GameStateTemplate,
  type OutcomeDefinition,
  type VariableValues,
} from "@/ecosystems/living-chronicles/game-state";
import type { GameSkeleton, ImportProblem } from "../types";
import type { ImportContext } from "./context";
import { DEFAULT_STRENGTH_BONUS } from "../prompt/limits";
import { problem } from "./problems";
import { toGameStateTemplate } from "./template";

const GAMES = 1500;
/** Every ending must stay within reach; which one comes up is up to the dice. */
const MIN_ENDING_SHARE = 0.1;
const MIN_FALLBACK_SHARE = 0.05;
const MAX_EXHAUSTED_SHARE = 0.4;
const SMALL_TABLE = 4;
/** How far an ending may drift at a small table before it is worth a warning. */
const MAX_SMALL_TABLE_DRIFT = 0.2;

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

type RollSetup = { check: Scene["checks"][number]; isStandIn: boolean; hasStrengthDie: boolean };

/** A typical table: the right hero or a stand-in rolls, someone helps every other time. */
function rollOutcome(scene: Scene, { check, isStandIn, hasStrengthDie }: RollSetup, rng: Rng) {
  const { outcomes } = scene;
  const natural = roll(rng, check.die);
  if (check.mode === "SCALE") return matchOutcome(outcomes, { group: check.group, success: null, natural });
  const isStrength = check.traitKey?.startsWith(STRENGTH_TRAIT_PREFIX) ?? false;
  const isOwnStrength = isStrength && !isStandIn;
  const isStrengthDie = isOwnStrength && hasStrengthDie;
  const hasBonus = isStrengthDie || (check.favoredSlotId != null && !isStandIn) || rng() < 0.5;
  const isHindered = scene.isHazardous || (isStandIn && check.requiredTag != null);
  const flatStrength = isOwnStrength && !hasStrengthDie ? DEFAULT_STRENGTH_BONUS : 0;
  const { success } = computeCheck({
    mode: "SKILL",
    sides: SKILL_DIE_SIDES,
    natural,
    traitValue: isStrength ? flatStrength : roll(rng, 4) - 1,
    standInBonus: isStandIn ? STAND_IN_BONUS : 0,
    helperCount: 0,
    weaknessActive: false,
    weaknessValue: 0,
    dc: check.dc,
    bonusRoll: hasBonus ? roll(rng, isStrengthDie ? 8 : 4) : 0,
    hindranceRoll: isHindered ? roll(rng, 6) : 0,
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

type TableOptions = {
  games?: number;
  /** Players at the table; the other roles are stood in for. */
  players?: number;
  /** Role of each named task, by `taskId`. */
  taskRoles?: Map<string, string>;
};

const taskId = (sceneKey: string, taskKey: string | null | undefined) => `${sceneKey}/${taskKey ?? ""}`;

/** Roles nobody plays in this game. */
function pickAbsent(roles: string[], players: number, rng: Rng): Set<string> {
  const rest = [...roles];
  while (rest.length > 0 && roles.length - rest.length < players) rest.splice(Math.floor(rng() * rest.length), 1);
  return new Set(rest);
}

export function simulateGames(
  template: GameStateTemplate,
  { games = GAMES, players = Infinity, taskRoles = new Map() }: TableOptions = {},
) {
  const rng = createRng(1);
  const roles = template.heroSlots.map((slot) => slot.key);
  const hasStrengthDie = resolveDiceConfig(null, template.level)?.strongBonus ?? false;
  const finale = splitFinale(template);
  const branches = finale.length > 0 ? finale : [null];
  /** option id ("" without a final decision) -> ending key -> games */
  const endings = new Map(branches.map((option) => [option?.id ?? "", new Map<string, number>()]));
  const finals: VariableValues[] = [];

  for (let game = 0; game < games; game += 1) {
    const absent = pickAbsent(roles, players, rng);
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
        const isStandIn = absent.has(taskRoles.get(taskId(scene.key, check?.taskKey)) ?? "");
        const outcome = check
          ? rollOutcome(scene, { check, isStandIn, hasStrengthDie }, rng)
          : group[Math.floor(rng() * group.length)];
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

/** Endings whose odds change a lot when only a few of the roles are played. */
function smallTableWarnings(
  skeleton: GameSkeleton,
  template: GameStateTemplate,
  full: ReturnType<typeof simulateGames>["endings"],
): ImportProblem[] {
  if (template.heroSlots.length <= SMALL_TABLE) return [];
  const taskRoles = new Map(
    skeleton.scenes.flatMap((scene) =>
      scene.tasks.flatMap((task) => (task.role ? [[taskId(scene.sceneKey, task.key), task.role] as const] : [])),
    ),
  );
  const small = simulateGames(template, { players: SMALL_TABLE, taskRoles }).endings;
  return template.endings.flatMap(({ key }) => {
    const shares = [...full].map(([option, counts]) => ({
      all: (counts.get(key) ?? 0) / GAMES,
      few: (small.get(option)?.get(key) ?? 0) / GAMES,
    }));
    const [worst] = shares.sort((a, b) => Math.abs(b.all - b.few) - Math.abs(a.all - a.few));
    if (!worst || Math.abs(worst.all - worst.few) <= MAX_SMALL_TABLE_DRIFT) return [];
    const params = { players: SMALL_TABLE, few: percent(worst.few), all: percent(worst.all) };
    const detail = `With ${SMALL_TABLE} players this ending comes up in ${params.few}% of simulated games, with all roles in ${params.all}%: use fewer required skills on the tasks that decide it`;
    return [problem("warning", "small_table", `endings.${key}`, detail, params)];
  });
}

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

  return [...rare, ...ignored, ...variables, ...smallTableWarnings(skeleton, template, endings)];
}
