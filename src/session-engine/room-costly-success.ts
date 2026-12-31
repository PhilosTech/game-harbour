import {
  applyEffects,
  initialVariables,
  NATURAL_FAILURE,
  type Effect,
  type VariableValues,
} from "@/ecosystems/living-chronicles/game-state";
import { hasAddOn } from "./room-add-ons";
import { planError, type PlanResult } from "./room-checks";
import type { JournalEntry, RoomState } from "./room-events";
import { findSceneGameData, transitionNarrationId, type RoomGameData, type RoomOutcomeDefinition } from "./room-game";
import { buildOutcomeEvents } from "./room-outcomes";

/** The furthest miss that can still be bought. */
export const COSTLY_SUCCESS_MAX_MISS = 3;

type AppliedEntry = Extract<JournalEntry, { kind: "outcome_applied" }>;
type PriceEffect = { variableKey: string; op: "add"; value: number };

export type CostlySuccess = { failure: AppliedEntry; success: RoomOutcomeDefinition; prices: PriceEffect[] };

/** Failures of the game push a counter one way more often than successes: that way is the price. */
function priceDirection(game: RoomGameData, variableKey: string): number {
  let score = 0;
  for (const { match, effects } of game.scenes.flatMap((scene) => scene.outcomes)) {
    if (!match || !("result" in match)) continue;
    for (const effect of effects) {
      if (effect.variableKey !== variableKey || effect.op !== "add") continue;
      score += match.result === "failure" ? Math.sign(effect.value) : -Math.sign(effect.value);
    }
  }
  return Math.sign(score);
}

function valuesWithout(state: RoomState, eventId: string): VariableValues {
  return state.journal.reduce((values, entry) => {
    if (entry.eventId === eventId) return values;
    if (entry.kind === "variable_adjusted") {
      return entry.undone ? values : { ...values, [entry.key]: entry.value };
    }
    if (entry.kind !== "outcome_applied" && entry.kind !== "hidden_applied" && entry.kind !== "twist_applied") return values;
    return entry.undone ? values : applyEffects(values, entry.effects, state.game.variables).values;
  }, initialVariables(state.game.variables));
}

/** What the host may offer for this failure; null when it was not a near miss or nothing can be paid. */
export function findCostlySuccess(state: RoomState, failureEventId: string): CostlySuccess | null {
  if (!hasAddOn(state.game, "COSTLY_SUCCESS")) return null;
  const failure = state.journal.find((entry) => entry.eventId === failureEventId);
  if (failure?.kind !== "outcome_applied" || failure.undone || state.activeScene?.sceneKey !== failure.sceneKey) return null;
  const roll = state.journal.find((entry) => entry.eventId === failure.checkEventId);
  if (roll?.kind !== "check_rolled") return null;
  const { check } = roll;
  if (check.success !== false || check.dc === null || check.natural === NATURAL_FAILURE) return null;
  if (check.dc - check.total > COSTLY_SUCCESS_MAX_MISS) return null;

  const success = findSceneGameData(state.game, failure.sceneKey)?.outcomes.find(
    ({ group, match }) => group === failure.group && match && "result" in match && match.result === "success",
  );
  if (!success || success.id === failure.outcomeId) return null;

  const values = applyEffects(valuesWithout(state, failureEventId), success.effects, state.game.variables).values;
  // Paying with what the success gives would only cancel it.
  const gained = new Set(success.effects.map((effect) => effect.variableKey));
  const prices = state.game.variables.flatMap((definition): PriceEffect[] => {
    if (gained.has(definition.key)) return [];
    const value = definition.kind === "COUNTER" ? priceDirection(state.game, definition.key) : 0;
    const price: PriceEffect = { variableKey: definition.key, op: "add", value };
    // A counter already at its limit would make the success free.
    return value !== 0 && applyEffects(values, [price], [definition]).atLimit.length === 0 ? [price] : [];
  });
  return prices.length > 0 ? { failure, success, prices } : null;
}

/** Turns the failure into a success that also costs one step of the chosen counter; one undo takes both back. */
export function planCostlySuccess(state: RoomState, failureEventId: string, variableKey: string): PlanResult {
  const offer = findCostlySuccess(state, failureEventId);
  const price = offer?.prices.find((item) => item.variableKey === variableKey);
  if (!offer || !price) return planError("Success at a cost is not available");

  const { failure, success } = offer;
  const effects: Effect[] = [...success.effects, price];
  const narrationId = transitionNarrationId(failure.sceneKey, failure.outcomeId);
  const shown = state.narrations.find((item) => item.narrationId === narrationId && item.visible);
  return {
    ok: true,
    events: [
      { type: "event_undone", eventId: failure.eventId },
      ...(shown ? [{ type: "narration_visibility" as const, ...shown, visible: false }] : []),
      ...buildOutcomeEvents(state, failure.sceneKey, { ...success, effects }, failure.checkEventId ?? undefined),
    ],
  };
}
