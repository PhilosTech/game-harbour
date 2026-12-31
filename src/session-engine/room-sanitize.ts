import type { VariableValues } from "@/ecosystems/living-chronicles/game-state";
import type { HeroSheet, RoomState } from "./room-events";
import type { RoomGameData } from "./room-game";
import { isTaskSettled } from "./room-tasks";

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

function markDoneTasks(state: RoomState): RoomState["activeScene"] {
  const scene = state.activeScene;
  if (!scene) return null;
  return {
    ...scene,
    visibleTasks: scene.visibleTasks.map((task) =>
      isTaskSettled(state, scene.sceneKey, task.id) ? { ...task, isDone: true } : task,
    ),
  };
}

function buildHeroSheet(state: RoomState, playerId: string): HeroSheet | null {
  const slotId = state.players.find((player) => player.id === playerId)?.character?.heroSlotId;
  const slot = state.game.heroSlots.find((item) => item.id === slotId);
  if (!slot) return null;
  const { level, skillTags = [], relations = [] } = state.game;
  return {
    skills: skillTags.filter((skill) => slot.tags?.includes(skill.key)),
    relations:
      level === "EXTENDED"
        ? relations.flatMap(({ slotAId, slotBId, kind, noteRu, noteEn }) => {
            if (slotAId !== slot.id && slotBId !== slot.id) return [];
            return [{ heroSlotId: slotAId === slot.id ? slotBId : slotAId, kind, noteRu, noteEn }];
          })
        : [],
  };
}

/**
 * Players see only dice faces and verdicts, visible variables and narrations the
 * host has shown. DC, modifiers, totals, outcomes, journal, forecast and notes stay host-only.
 * `playerId` adds that player's own skills and relations.
 */
export function sanitizeStateForPlayers(state: RoomState, playerId?: string): RoomState {
  return {
    ...state,
    activeScene: markDoneTasks(state),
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
    heroSheet: playerId ? buildHeroSheet(state, playerId) : null,
  };
}
