import { isValueValidFor } from "@/ecosystems/living-chronicles/game-state";
import {
  planCheckRoll,
  planError,
  rollCheckDice,
  validateCheckRequest,
  type PlanResult,
} from "./room-checks";
import type { RoomEventPayload, RoomState } from "./room-events";
import { findSceneGameData, transitionNarrationId } from "./room-game";
import { planHiddenApply, planHiddenRoll } from "./room-hidden-event";
import type { HostAction } from "./room-host-action-schema";

/** Actions with their own DB side effects, handled by the realtime server directly. */
export type LifecycleHostAction = Extract<
  HostAction,
  { type: "session_started" | "session_ended" | "dice_roll_request" }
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
  const events: RoomEventPayload[] = [];
  // A new request replaces the one in flight, e.g. the host rolls for a player whose phone died.
  if (state.pendingCheck) {
    events.push({ type: "check_cancelled", requestId: state.pendingCheck.requestId });
  }
  events.push({ type: "check_requested", request });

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

  const groupTaken = state.appliedOutcomes.some(
    (applied) => applied.sceneKey === action.sceneKey && applied.group === outcome.group,
  );
  if (groupTaken) return planError("Outcome already applied in this group");

  if (
    action.checkEventId !== undefined &&
    !state.journal.some(
      (entry) => entry.kind === "check_rolled" && entry.eventId === action.checkEventId,
    )
  ) {
    return planError("Check not found");
  }

  const applied: RoomEventPayload = {
    type: "outcome_applied",
    sceneKey: action.sceneKey,
    outcomeId: outcome.id,
    group: outcome.group,
    labelRu: outcome.labelRu,
    labelEn: outcome.labelEn,
    effects: outcome.effects,
    ...(action.checkEventId ? { checkEventId: action.checkEventId } : {}),
  };
  const hasTransition = Boolean(outcome.textRu?.trim() || outcome.textEn?.trim());
  if (!state.autoShowTransition || !hasTransition) return planned(applied);

  return planned(applied, {
    type: "narration_visibility",
    narrationId: transitionNarrationId(action.sceneKey, outcome.id),
    kind: "transition",
    textRu: outcome.textRu ?? "",
    textEn: outcome.textEn ?? "",
    visible: true,
  });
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
      target?.kind === "hidden_applied") &&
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
    case "dice_roll_dismissed":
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
      return state.pendingCheck?.requestId === action.requestId
        ? planned(action)
        : planError("No check requested");
    case "outcome_applied":
      return planOutcomeApplied(action, state);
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
    case "group_skipped":
      return state.activeScene?.sceneKey === action.sceneKey
        ? planned(action)
        : planError("Scene is not active");
  }
}
