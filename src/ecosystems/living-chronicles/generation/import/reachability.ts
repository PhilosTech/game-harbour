import type { Condition, Effect, VariableValue } from "@/ecosystems/living-chronicles/game-state";
import type { GameSkeleton, SkeletonOutcome, SkeletonScene, SkeletonVariable } from "../types";

/** Outcome groups that happen whatever roles are at the table. */
export function sharedGroups(scene: SkeletonScene): SkeletonOutcome[][] {
  const roleGroups = new Set(scene.checks.filter((check) => check.role !== null).map((check) => check.group));
  const groups = new Map<string, SkeletonOutcome[]>();
  for (const outcome of scene.outcomes) {
    if (roleGroups.has(outcome.group)) continue;
    groups.set(outcome.group, [...(groups.get(outcome.group) ?? []), outcome]);
  }
  return [...groups.values()];
}

function applyEffects(variable: SkeletonVariable, start: number, effects: Effect[]): number {
  return effects.reduce((current, effect) => {
    if (effect.variableKey !== variable.key || typeof effect.value !== "number") return current;
    const next = effect.op === "add" ? current + effect.value : effect.value;
    return Math.min(variable.max ?? next, Math.max(variable.min ?? next, next));
  }, start);
}

function counterBounds(skeleton: GameSkeleton, variable: SkeletonVariable) {
  let low = Number(variable.initial);
  let high = low;
  for (const group of skeleton.scenes.flatMap(sharedGroups)) {
    const lows = group.map((outcome) => applyEffects(variable, low, outcome.effects));
    const highs = group.map((outcome) => applyEffects(variable, high, outcome.effects));
    low = Math.min(...lows);
    high = Math.max(...highs);
  }
  return { low, high };
}

function settableValues(skeleton: GameSkeleton, variable: SkeletonVariable): Set<VariableValue> {
  const values = new Set<VariableValue>([variable.initial]);
  for (const outcome of skeleton.scenes.flatMap(sharedGroups).flat()) {
    for (const effect of outcome.effects) {
      if (effect.variableKey === variable.key && effect.op === "set") values.add(effect.value);
    }
  }
  return values;
}

function isMet(skeleton: GameSkeleton, variable: SkeletonVariable, condition: Condition): boolean {
  if (variable.kind !== "COUNTER") {
    const values = [...settableValues(skeleton, variable)];
    return values.some((value) => (condition.op === "neq" ? value !== condition.value : value === condition.value));
  }
  const { low, high } = counterBounds(skeleton, variable);
  const target = Number(condition.value);
  const met: Record<Condition["op"], boolean> = {
    eq: low <= target && target <= high,
    neq: !(low === target && high === target),
    gte: high >= target,
    gt: high > target,
    lte: low <= target,
    lt: low < target,
  };
  return met[condition.op];
}

/** Rough estimate: each condition is judged on its own, not along one path. */
export function findUnreachableEndings(skeleton: GameSkeleton) {
  const variables = new Map(skeleton.variables.map((variable) => [variable.key, variable]));
  return skeleton.endings.flatMap((ending) => {
    const blocked = ending.conditions.find((condition) => {
      const variable = variables.get(condition.variableKey);
      return variable !== undefined && !isMet(skeleton, variable, condition);
    });
    return blocked ? [{ endingKey: ending.key, variableKey: blocked.variableKey }] : [];
  });
}
