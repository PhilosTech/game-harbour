import type { Condition, EndingDefinition, VariableValue, VariableValues } from "./types";

export type MissingCondition = {
  condition: Condition;
  current: VariableValue | undefined;
  /** Signed counter change still needed ("Evidence +1"); null when only "= value" can be shown. */
  delta: number | null;
  /** Counter: steps still needed; flag / choice / unknown variable: 1. */
  distance: number;
};

export type EndingProgress = {
  key: string;
  satisfied: boolean;
  missing: MissingCondition[];
  distance: number;
};

export type EndingForecast = {
  /** First satisfied ending by priority, else the closest one (ties by priority); null without endings. */
  leadingKey: string | null;
  /** Non-fallback endings in priority order. */
  endings: EndingProgress[];
  /** Shown as "if nothing comes together". */
  fallbackKey: string | null;
};

function byPriority(endings: EndingDefinition[]): EndingDefinition[] {
  return [...endings].sort((a, b) => a.order - b.order);
}

export function isConditionMet(condition: Condition, current: VariableValue | undefined): boolean {
  if (current === undefined) return false;
  const target = condition.value;
  switch (condition.op) {
    case "eq":
      return current === target;
    case "neq":
      return current !== target;
    default:
      if (typeof current !== "number" || typeof target !== "number") return false;
      if (condition.op === "gte") return current >= target;
      if (condition.op === "lte") return current <= target;
      if (condition.op === "gt") return current > target;
      return current < target;
  }
}

/** Signed counter change that would satisfy the condition; null when not a counter comparison. */
function counterDelta(condition: Condition, current: number, target: number): number | null {
  switch (condition.op) {
    case "eq":
    case "gte":
    case "lte":
      return target - current;
    case "gt":
      return target + 1 - current;
    case "lt":
      return target - 1 - current;
    case "neq":
      return null;
  }
}

function describeMissing(condition: Condition, current: VariableValue | undefined): MissingCondition {
  if (typeof current === "number" && typeof condition.value === "number") {
    const delta = counterDelta(condition, current, condition.value);
    return { condition, current, delta, distance: delta === null ? 1 : Math.abs(delta) };
  }
  return { condition, current, delta: null, distance: 1 };
}

export function evaluateEnding(ending: EndingDefinition, variables: VariableValues): EndingProgress {
  const missing = ending.conditions
    .filter((condition) => !isConditionMet(condition, variables[condition.variableKey]))
    .map((condition) => describeMissing(condition, variables[condition.variableKey]));
  const distance = missing.reduce((sum, item) => sum + item.distance, 0);
  return { key: ending.key, satisfied: missing.length === 0, missing, distance };
}

/**
 * Mid-game forecast as distance, not percentages. The fallback ending is excluded
 * from the race and only reported as `fallbackKey`.
 */
export function evaluateEndings(endings: EndingDefinition[], variables: VariableValues): EndingForecast {
  const ordered = byPriority(endings);
  const progress = ordered.filter((ending) => !ending.isFallback).map((ending) => evaluateEnding(ending, variables));
  const fallbackKey = ordered.find((ending) => ending.isFallback)?.key ?? null;

  const firstSatisfied = progress.find((item) => item.satisfied);
  let leading: EndingProgress | undefined = firstSatisfied;
  if (!leading) {
    for (const item of progress) {
      if (!leading || item.distance < leading.distance) leading = item;
    }
  }

  return { leadingKey: leading?.key ?? null, endings: progress, fallbackKey };
}

/** Final scene only: the first fully satisfied ending by priority, otherwise the fallback. */
export function resolveFinalEnding(
  endings: EndingDefinition[],
  variables: VariableValues,
): EndingDefinition | null {
  const ordered = byPriority(endings);
  const winner = ordered.find(
    (ending) => !ending.isFallback && ending.conditions.every((c) => isConditionMet(c, variables[c.variableKey])),
  );
  return winner ?? ordered.find((ending) => ending.isFallback) ?? null;
}
