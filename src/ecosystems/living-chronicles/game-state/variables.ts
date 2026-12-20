import type { Effect, VariableDefinition, VariableValue, VariableValues } from "./types";

export type ApplyEffectsResult = {
  values: VariableValues;
  /** Keys whose change was cut by min/max ("at limit" mark). */
  atLimit: string[];
  /** Effects that do not fit their variable (unknown key, wrong kind or value); skipped. */
  ignored: Effect[];
};

export function initialVariables(definitions: VariableDefinition[]): VariableValues {
  const values: VariableValues = {};
  for (const definition of definitions) {
    values[definition.key] = definition.initialValue;
  }
  return values;
}

export function isValueValidFor(definition: VariableDefinition, value: VariableValue): boolean {
  switch (definition.kind) {
    case "COUNTER":
      return typeof value === "number" && Number.isInteger(value);
    case "FLAG":
      return typeof value === "boolean";
    case "CHOICE":
      return typeof value === "string" && (definition.options ?? []).some((option) => option.key === value);
  }
}

function clampCounter(definition: VariableDefinition, raw: number): { value: number; clamped: boolean } {
  const min = definition.minValue ?? Number.NEGATIVE_INFINITY;
  const max = definition.maxValue ?? Number.POSITIVE_INFINITY;
  const value = Math.min(max, Math.max(min, raw));
  return { value, clamped: value !== raw };
}

/**
 * Applies effects in order. Counters are clamped to min..max; reaching a limit ends nothing,
 * it is only reported in `atLimit`. Invalid effects are skipped rather than thrown, because
 * effects are copied into session events and the template may change mid-game.
 */
export function applyEffects(
  variables: VariableValues,
  effects: Effect[],
  definitions: VariableDefinition[],
): ApplyEffectsResult {
  const byKey = new Map(definitions.map((definition) => [definition.key, definition]));
  const values: VariableValues = { ...variables };
  const atLimit = new Set<string>();
  const ignored: Effect[] = [];

  for (const effect of effects) {
    const definition = byKey.get(effect.variableKey);
    if (!definition) {
      ignored.push(effect);
      continue;
    }

    const current = values[definition.key] ?? definition.initialValue;

    if (effect.op === "add") {
      if (definition.kind !== "COUNTER" || typeof current !== "number" || !Number.isInteger(effect.value)) {
        ignored.push(effect);
        continue;
      }
      const { value, clamped } = clampCounter(definition, current + effect.value);
      values[definition.key] = value;
      if (clamped) atLimit.add(definition.key);
      continue;
    }

    if (!isValueValidFor(definition, effect.value)) {
      ignored.push(effect);
      continue;
    }
    if (definition.kind === "COUNTER" && typeof effect.value === "number") {
      const { value, clamped } = clampCounter(definition, effect.value);
      values[definition.key] = value;
      if (clamped) atLimit.add(definition.key);
      continue;
    }
    values[definition.key] = effect.value;
  }

  return { values, atLimit: [...atLimit], ignored };
}

export type GameStateEvent =
  | { eventId: string; type: "outcome_applied"; effects: Effect[] }
  | { eventId: string; type: "variable_adjusted"; key: string; value: VariableValue }
  | { eventId: string; type: "event_undone"; targetEventId: string };

export type ReplayedGameState = {
  values: VariableValues;
  /** eventId -> keys that hit a limit when that event was applied. */
  atLimitByEvent: Record<string, string[]>;
  undoneEventIds: string[];
};

/**
 * Undo is a rebuild, not an inverse effect: undone events are skipped while replaying
 * from the initial values, so undo stays correct even when an effect was clamped.
 */
export function replayVariables(
  definitions: VariableDefinition[],
  events: GameStateEvent[],
): ReplayedGameState {
  const undone = new Set<string>();
  for (const event of events) {
    if (event.type === "event_undone") undone.add(event.targetEventId);
  }

  let values = initialVariables(definitions);
  const atLimitByEvent: Record<string, string[]> = {};

  for (const event of events) {
    if (event.type === "event_undone" || undone.has(event.eventId)) continue;
    const effects: Effect[] =
      event.type === "outcome_applied"
        ? event.effects
        : [{ variableKey: event.key, op: "set", value: event.value }];
    const result = applyEffects(values, effects, definitions);
    values = result.values;
    if (result.atLimit.length > 0) atLimitByEvent[event.eventId] = result.atLimit;
  }

  return { values, atLimitByEvent, undoneEventIds: [...undone] };
}
