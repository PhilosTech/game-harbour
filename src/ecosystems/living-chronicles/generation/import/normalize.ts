import { STRENGTH_TRAIT_PREFIX } from "@/ecosystems/living-chronicles/game-state";
import type { VariableValue } from "@/ecosystems/living-chronicles/game-state";
import type {
  GameSkeleton,
  GenerationGameData,
  SkeletonOutcome,
  SkeletonRelation,
  SkeletonVariable,
} from "../types";
import { heroKeyResolver } from "./context";
import { normalizeKey } from "./keys";

const GROUP_ROLES = new Set(["group", "team", "all", "группа", "команда", "все"]);

function clamp(variable: SkeletonVariable | undefined, value: VariableValue): VariableValue {
  if (!variable) return value;
  if (variable.kind === "CHOICE") return String(value);
  if (variable.kind !== "COUNTER" || typeof value !== "number") return value;
  const { min, max } = variable;
  if (min !== null && max !== null && min > max) return value;
  return Math.min(max ?? value, Math.max(min ?? value, value));
}

/** Puts the ranges of each group in ascending order without moving other outcomes. */
function sortRanges(outcomes: SkeletonOutcome[]): SkeletonOutcome[] {
  const rangeMin = (outcome: SkeletonOutcome) => (outcome.match && "min" in outcome.match ? outcome.match.min : null);
  const queues = new Map<string, SkeletonOutcome[]>();
  for (const outcome of outcomes) {
    if (rangeMin(outcome) === null) continue;
    queues.set(outcome.group, [...(queues.get(outcome.group) ?? []), outcome]);
  }
  for (const queue of queues.values()) queue.sort((a, b) => rangeMin(a)! - rangeMin(b)!);
  return outcomes.map((outcome) => (rangeMin(outcome) === null ? outcome : queues.get(outcome.group)!.shift()!));
}

/** Silent fixes that need the whole skeleton or the host's data. */
export function normalizeSkeleton(skeleton: GameSkeleton, data: GenerationGameData): GameSkeleton {
  const hero = heroKeyResolver(data);
  const traits = new Map(data.traits.map((trait) => [normalizeKey(trait.key), trait.key]));
  const trait = (key: string) =>
    key.startsWith(STRENGTH_TRAIT_PREFIX)
      ? `${STRENGTH_TRAIT_PREFIX}${hero(key.slice(STRENGTH_TRAIT_PREFIX.length))}`
      : (traits.get(key) ?? key);

  const heroKeys = new Set(data.heroes.map((item) => item.key));
  // Models tend to name the group instead of leaving the role empty.
  const taskRole = (role: string | null) => {
    const key = role && hero(role);
    return key && !heroKeys.has(key) && GROUP_ROLES.has(key.trim().toLowerCase()) ? null : key;
  };

  const variables = skeleton.variables.map((variable) => ({
    ...variable,
    initial: clamp(variable, variable.initial),
  }));
  const byKey = new Map(variables.map((variable) => [variable.key, variable]));
  const heroOrder = new Map(data.heroes.map((item, index) => [item.key, index]));
  const orderPair = (relation: SkeletonRelation): SkeletonRelation => {
    const [roleA, roleB] = [hero(relation.roleA), hero(relation.roleB)];
    const isSwapped = (heroOrder.get(roleA) ?? 0) > (heroOrder.get(roleB) ?? 0);
    return { ...relation, roleA: isSwapped ? roleB : roleA, roleB: isSwapped ? roleA : roleB };
  };

  return {
    ...skeleton,
    variables,
    endings: skeleton.endings.map((ending) => ({
      ...ending,
      conditions: ending.conditions.map((condition) => ({
        ...condition,
        value: clamp(byKey.get(condition.variableKey), condition.value),
      })),
    })),
    scenes: skeleton.scenes.map((scene) => ({
      ...scene,
      tasks: scene.tasks.map((task) => ({ ...task, role: taskRole(task.role) })),
      focusRoles: [...new Set(scene.focusRoles.map(hero))],
      checks: scene.checks.map((check) => ({
        ...check,
        trait: check.trait === null ? null : trait(check.trait),
        // Scale rolls take no modifier dice.
        requiredTag: check.mode === "SKILL" ? (check.requiredTag ?? null) : null,
        favoredRole: check.mode === "SKILL" && check.favoredRole ? hero(check.favoredRole) : null,
      })),
      hiddenTable: [...scene.hiddenTable].sort((a, b) => a.min - b.min),
      outcomes: sortRanges(
        scene.outcomes.map((outcome) => ({
          ...outcome,
          effects: outcome.effects.map((effect) =>
            effect.op === "set"
              ? { ...effect, value: clamp(byKey.get(effect.variableKey), effect.value) }
              : effect,
          ),
        })),
      ),
    })),
    heroTags: skeleton.heroTags.map((item) => ({ role: hero(item.role), tags: [...new Set(item.tags)] })),
    relations: skeleton.relations.map(orderPair),
  };
}
