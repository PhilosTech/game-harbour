import {
  evaluateEndings,
  replayVariables,
  toPlayerCheckPrompt,
  type GameStateEvent,
} from "@/ecosystems/living-chronicles/game-state";
import type {
  JournalEntry,
  Narration,
  PersistedRoomEvent,
  RoomState,
} from "./room-events";

/** Only these events can be undone; undo is a rebuild that skips them. */
export const UNDOABLE_EVENT_TYPES = new Set<PersistedRoomEvent["type"]>([
  "outcome_applied",
  "variable_adjusted",
  "hidden_applied",
  "twist_applied",
]);

function withPendingChecks(
  state: RoomState,
  pendingCheck: RoomState["pendingCheck"],
  pairedCheck: RoomState["pairedCheck"] = null,
): RoomState {
  const toPrompt = (request: RoomState["pendingCheck"]) =>
    request && !request.rolledByHost ? toPlayerCheckPrompt(request) : null;
  return {
    ...state,
    pendingCheck,
    checkPrompt: toPrompt(pendingCheck),
    pairedCheck,
    pairedPrompt: toPrompt(pairedCheck),
  };
}

function withoutCheck(state: RoomState, requestId: string): RoomState {
  const { pendingCheck, pairedCheck } = state;
  const [first = null, second = null] = [pendingCheck, pairedCheck].filter(
    (request) => request !== null && request.requestId !== requestId,
  );
  return withPendingChecks(state, first, second);
}

function upsertNarration(
  narrations: Narration[],
  narration: Narration,
): Narration[] {
  const rest = narrations.filter(
    (item) => item.narrationId !== narration.narrationId,
  );
  return [...rest, narration];
}

function appendJournal(state: RoomState, entry: JournalEntry): RoomState {
  return { ...state, journal: [...state.journal, entry] };
}

/**
 * Reduces stage-1 game-state events. Returns null for other event types.
 * Variables, "at limit" marks, undo and the forecast are filled by finalizeGameState.
 */
export function applyGameStateEvent(
  state: RoomState,
  event: PersistedRoomEvent,
): RoomState | null {
  const base = { eventId: event.id, createdAt: event.createdAt };

  switch (event.type) {
    case "check_requested":
      return event.alongside && state.pendingCheck
        ? withPendingChecks(state, state.pendingCheck, event.request)
        : withPendingChecks({ ...state, lastVerdict: null }, event.request);
    case "check_cancelled":
      if (![state.pendingCheck, state.pairedCheck].some((request) => request?.requestId === event.requestId)) {
        return state;
      }
      return appendJournal(withoutCheck(state, event.requestId), {
        ...base,
        kind: "check_cancelled",
        requestId: event.requestId,
      });
    case "check_rolled": {
      const next = withoutCheck(state, event.check.requestId);
      return appendJournal(
        { ...next, lastCheck: event.check, lastCheckEventId: event.id },
        { ...base, kind: "check_rolled", check: event.check },
      );
    }
    case "check_verdict":
      return { ...state, lastVerdict: event.verdict };
    case "outcome_applied":
      return appendJournal(state, {
        ...base,
        kind: "outcome_applied",
        sceneKey: event.sceneKey,
        outcomeId: event.outcomeId,
        group: event.group,
        labelRu: event.labelRu,
        labelEn: event.labelEn,
        effects: event.effects,
        checkEventId: event.checkEventId ?? null,
        atLimit: [],
        undone: false,
      });
    case "variable_adjusted":
      return appendJournal(state, {
        ...base,
        kind: "variable_adjusted",
        key: event.key,
        value: event.value,
        reason: event.reason ?? null,
        atLimit: [],
        undone: false,
      });
    case "hidden_rolled":
      return appendJournal(state, {
        ...base,
        kind: "hidden_rolled",
        sceneKey: event.sceneKey,
        value: event.value,
        rowIndex: event.rowIndex,
      });
    case "hidden_applied":
      return appendJournal(state, {
        ...base,
        kind: "hidden_applied",
        sceneKey: event.sceneKey,
        rowIndex: event.rowIndex,
        effects: event.effects,
        atLimit: [],
        undone: false,
      });
    case "twist_applied":
      return appendJournal(state, {
        ...base,
        kind: "twist_applied",
        sceneKey: event.sceneKey,
        effects: event.effects,
        atLimit: [],
        undone: false,
      });
    case "event_undone":
      return appendJournal(state, {
        ...base,
        kind: "event_undone",
        targetEventId: event.eventId,
      });
    case "narration_visibility":
      return {
        ...state,
        narrations: upsertNarration(state.narrations, {
          narrationId: event.narrationId,
          kind: event.kind,
          textRu: event.textRu,
          textEn: event.textEn,
          visible: event.visible,
        }),
      };
    case "ending_declared":
      return appendJournal(
        { ...state, declaredEndingKey: event.endingKey },
        {
          ...base,
          kind: "ending_declared",
          endingKey: event.endingKey,
          manual: event.manual,
        },
      );
    case "host_preferences_updated":
      return { ...state, autoShowTransition: event.autoShowTransition };
    case "group_skipped": {
      if (state.activeScene?.sceneKey !== event.sceneKey) return state;
      const rest = state.skippedGroups.filter((group) => group !== event.group);
      return { ...state, skippedGroups: event.skipped ? [...rest, event.group] : rest };
    }
    case "host_notes_updated":
      return { ...state, hostNotes: event.notes };
    default:
      return null;
  }
}

/** A new scene starts with no check in flight and no verdict banner. */
export function resetSceneCheckState(state: RoomState): RoomState {
  return {
    ...withPendingChecks(state, null),
    lastCheck: null,
    lastCheckEventId: null,
    lastVerdict: null,
    skippedGroups: [],
  };
}

function toGameStateEvents(events: PersistedRoomEvent[]): GameStateEvent[] {
  const result: GameStateEvent[] = [];
  for (const event of events) {
    if (event.type === "outcome_applied" || event.type === "hidden_applied" || event.type === "twist_applied") {
      // Replay treats them the same way: a list of effects that can be undone.
      result.push({
        eventId: event.id,
        type: "outcome_applied",
        effects: event.effects,
      });
    } else if (event.type === "variable_adjusted") {
      result.push({
        eventId: event.id,
        type: "variable_adjusted",
        key: event.key,
        value: event.value,
      });
    } else if (event.type === "event_undone") {
      result.push({
        eventId: event.id,
        type: "event_undone",
        targetEventId: event.eventId,
      });
    }
  }
  return result;
}

/**
 * Replays variables from the template's initial values, skipping undone events,
 * then marks the journal and computes the forecast.
 */
export function finalizeGameState(
  state: RoomState,
  events: PersistedRoomEvent[],
): RoomState {
  const replay = replayVariables(
    state.game.variables,
    toGameStateEvents(events),
  );
  const undone = new Set(replay.undoneEventIds);

  const journal = state.journal.map((entry) =>
    entry.kind === "outcome_applied" ||
    entry.kind === "variable_adjusted" ||
    entry.kind === "hidden_applied" ||
    entry.kind === "twist_applied"
      ? {
          ...entry,
          atLimit: replay.atLimitByEvent[entry.eventId] ?? [],
          undone: undone.has(entry.eventId),
        }
      : entry,
  );

  const appliedOutcomes = journal.flatMap((entry) =>
    entry.kind === "outcome_applied" && !entry.undone
      ? [
          {
            eventId: entry.eventId,
            sceneKey: entry.sceneKey,
            group: entry.group,
            outcomeId: entry.outcomeId,
          },
        ]
      : [],
  );

  return {
    ...state,
    variables: replay.values,
    journal,
    appliedOutcomes,
    forecast:
      state.game.endings.length > 0
        ? evaluateEndings(state.game.endings, replay.values)
        : null,
  };
}
