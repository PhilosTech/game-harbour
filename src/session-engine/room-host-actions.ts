import { isValueValidFor } from "@/ecosystems/living-chronicles/game-state";
import {
  planCheckRoll,
  planError,
  rollCheckDice,
  validateCheckRequest,
  type PlanResult,
} from "./room-checks";
import type { RoomEventPayload, RoomState } from "./room-events";
import { findSceneGameData } from "./room-game";
import { planHiddenApply, planHiddenRoll } from "./room-hidden-event";
import { buildOutcomeEvents, isGroupSettled } from "./room-outcomes";
import { hasAddOn, planTwist } from "./room-add-ons";
import { planCostlySuccess } from "./room-costly-success";
import type { HostAction } from "./room-host-action-schema";

/** Actions with their own DB side effects, handled by the realtime server directly. */
export type LifecycleHostAction = Extract<
  HostAction,
  { type: "session_started" | "session_ended" }
>;

export type PlannedHostAction = Exclude<HostAction, LifecycleHostAction>;

export type HostActionContext = {
  newId: () => string;
  /** Float in [0, 1), like Math.random. */
  rng: () => number;
};

function planned(...events: RoomEventPayload[]): PlanResult {
  return { ok: true, events };
}

function planCheckRequested(
  action: Extract<HostAction, { type: "check_requested" }>,
  state: RoomState,
  context: HostActionContext,
): PlanResult {
  const validation = validateCheckRequest(action.request, state, context.newId());
  if (!validation.ok) return planError(validation.error);

  const { request } = validation;
  const { pendingCheck, pairedCheck } = state;
  const isAlongside = Boolean(action.alongside && pendingCheck);
  if (isAlongside && (!hasAddOn(state.game, "PAIR_TASKS") || pairedCheck || pendingCheck?.playerId === request.playerId)) {
    return planError("Two rolls at once are not available");
  }
  if (request.itemKey && isAlongside && pendingCheck?.itemKey === request.itemKey) {
    return planError("Item is not available");
  }
  const events: RoomEventPayload[] = [];
  // A new request replaces the ones in flight, e.g. the host rolls for a player whose phone died.
  if (!isAlongside) {
    for (const old of [pendingCheck, pairedCheck]) {
      if (old) events.push({ type: "check_cancelled", requestId: old.requestId });
    }
  }
  events.push({ type: "check_requested", request, ...(isAlongside ? { alongside: true } : {}) });

  if (!request.rolledByHost) return planned(...events);

  const roll = planCheckRoll(state, request, rollCheckDice(request, context.rng));
  return roll.ok ? planned(...events, ...roll.events) : roll;
}

function planOutcomeApplied(
  action: Extract<HostAction, { type: "outcome_applied" }>,
  state: RoomState,
): PlanResult {
  const outcome = findSceneGameData(state.game, action.sceneKey)?.outcomes.find(
    (item) => item.id === action.outcomeId,
  );
  if (!outcome) return planError("Outcome not found");

  if (isGroupSettled(state, action.sceneKey, outcome.group)) {
    return planError("Outcome already applied in this group");
  }

  if (
    action.checkEventId !== undefined &&
    !state.journal.some(
      (entry) => entry.kind === "check_rolled" && entry.eventId === action.checkEventId,
    )
  ) {
    return planError("Check not found");
  }

  return planned(...buildOutcomeEvents(state, action.sceneKey, outcome, action.checkEventId));
}

function planVariableAdjusted(
  action: Extract<HostAction, { type: "variable_adjusted" }>,
  state: RoomState,
): PlanResult {
  const definition = state.game.variables.find((item) => item.key === action.key);
  if (!definition || !isValueValidFor(definition, action.value)) {
    return planError("Invalid variable value");
  }
  if (
    typeof action.value === "number" &&
    ((definition.minValue !== null && action.value < definition.minValue) ||
      (definition.maxValue !== null && action.value > definition.maxValue))
  ) {
    return planError("Invalid variable value");
  }
  return planned(action);
}

function planEventUndone(
  action: Extract<HostAction, { type: "event_undone" }>,
  state: RoomState,
): PlanResult {
  const target = state.journal.find((entry) => entry.eventId === action.eventId);
  const canUndo =
    (target?.kind === "outcome_applied" ||
      target?.kind === "variable_adjusted" ||
      target?.kind === "hidden_applied" ||
      target?.kind === "twist_applied") &&
    !target.undone;
  return canUndo ? planned(action) : planError("Nothing to undo");
}

/**
 * Validates a parsed host action against the current room and returns the events to
 * persist and broadcast, in order. Template data (labels, effects) is copied here.
 */
export function planHostAction(
  action: PlannedHostAction,
  state: RoomState,
  context: HostActionContext,
): PlanResult {
  const isActive = state.phase === "ACTIVE";

  switch (action.type) {
    case "scene_started":
    case "scene_text_visibility":
    case "scene_task_visibility":
    case "scene_illustration_visibility":
    case "scene_ended":
      return planned(action);
    case "host_notes_updated":
    case "host_preferences_updated":
      return state.phase === "ENDED" ? planError("Session has ended") : planned(action);
    default:
      break;
  }

  if (!isActive) return planError("Game is not active");

  switch (action.type) {
    case "check_requested":
      return planCheckRequested(action, state, context);
    case "check_cancelled":
      return [state.pendingCheck, state.pairedCheck].some((request) => request?.requestId === action.requestId)
        ? planned(action)
        : planError("No check requested");
    case "outcome_applied":
      return planOutcomeApplied(action, state);
    case "costly_success":
      return planCostlySuccess(state, action.eventId, action.variableKey);
    case "twist_applied":
      return planTwist(state, action.sceneKey);
    case "hidden_rolled":
      return planHiddenRoll(state, action.sceneKey, context.rng);
    case "hidden_applied":
      return planHiddenApply(state, action.sceneKey, action.rowIndex);
    case "variable_adjusted":
      return planVariableAdjusted(action, state);
    case "event_undone":
      return planEventUndone(action, state);
    case "ending_declared":
      return state.game.endings.some((ending) => ending.key === action.endingKey)
        ? planned(action)
        : planError("Ending not found");
    case "narration_visibility":
      return planned(action);
    case "task_prepared": {
      const known = new Set(state.players.map((player) => player.id));
      if (!state.activeScene) return planError("Scene is not active");
      return [action.setup.playerId, ...action.setup.helperPlayerIds].every((id) => known.has(id))
        ? planned(action)
        : planError("Player not found");
    }
    case "group_skipped":
      return state.activeScene?.sceneKey === action.sceneKey
        ? planned(action)
        : planError("Scene is not active");
  }
}
