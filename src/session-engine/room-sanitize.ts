import type { VariableValues } from "@/ecosystems/living-chronicles/game-state";
import type { RoomState } from "./room-events";
import type { RoomGameData } from "./room-game";

function sanitizeGameData(game: RoomGameData): RoomGameData {
  return {
    level: game.level,
    variables: game.variables.filter((variable) => variable.visibleToPlayers),
    endings: [],
    scenes: [],
    traits: [],
    heroSlots: [],
  };
}

function pickVisibleVariables(state: RoomState): VariableValues {
  const visible: VariableValues = {};
  for (const variable of state.game.variables) {
    if (variable.visibleToPlayers && variable.key in state.variables) {
      visible[variable.key] = state.variables[variable.key];
    }
  }
  return visible;
}

/**
 * Players see only dice faces and verdicts, visible variables and narrations the
 * host has shown. DC, modifiers, totals, outcomes, journal, forecast and notes stay host-only.
 */
export function sanitizeStateForPlayers(state: RoomState): RoomState {
  return {
    ...state,
    hostPrivateNotes: [],
    game: sanitizeGameData(state.game),
    variables: pickVisibleVariables(state),
    journal: [],
    appliedOutcomes: [],
    pendingCheck: null,
    lastCheck: null,
    lastCheckEventId: null,
    narrations: state.narrations.filter((narration) => narration.visible),
    declaredEndingKey: null,
    autoShowTransition: false,
    skippedGroups: [],
    hostNotes: {},
    forecast: null,
  };
}
