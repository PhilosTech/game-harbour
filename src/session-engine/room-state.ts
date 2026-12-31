import type {
  PersistedRoomEvent,
  PlayerSnapshot,
  RoomState,
  SessionPhase,
} from "./room-events";
import { createInitialRoomState } from "./room-events";
import { createEmptyRoomGameData, type RoomGameData } from "./room-game";
import {
  applyGameStateEvent,
  finalizeGameState,
  resetSceneCheckState,
} from "./room-game-state";

function completeActiveScene(state: RoomState): RoomState {
  if (!state.activeScene) {
    return state;
  }

  const completedSceneKeys = state.completedSceneKeys.includes(
    state.activeScene.sceneKey,
  )
    ? state.completedSceneKeys
    : [...state.completedSceneKeys, state.activeScene.sceneKey];

  return {
    ...state,
    completedSceneKeys,
    activeScene: null,
  };
}

export function buildRoomState(
  sessionId: string,
  roomCode: string,
  phase: SessionPhase,
  players: PlayerSnapshot[],
  events: PersistedRoomEvent[],
  gameTitleRu = "",
  gameTitleEn = "",
  game: RoomGameData = createEmptyRoomGameData(),
): RoomState {
  let state = createInitialRoomState(
    sessionId,
    roomCode,
    gameTitleRu,
    gameTitleEn,
  );
  state.phase = phase;
  state.players = players;
  state.game = game;

  for (const event of events) {
    state = applyRoomEvent(state, event);
  }

  return finalizeGameState(state, events);
}

export function applyRoomEvent(
  state: RoomState,
  event: PersistedRoomEvent,
): RoomState {
  switch (event.type) {
    case "player_joined":
      if (state.players.some((player) => player.id === event.player.id)) {
        return state;
      }
      return {
        ...state,
        players: [...state.players, event.player],
      };
    case "player_left":
      return {
        ...state,
        players: state.players.filter((player) => player.id !== event.playerId),
      };
    case "session_started":
      return { ...state, phase: "ACTIVE" };
    case "scene_started": {
      const afterComplete = resetSceneCheckState(completeActiveScene(state));
      return {
        ...afterComplete,
        narrations: afterComplete.narrations.map((narration) =>
          narration.kind === "transition" ? { ...narration, visible: false } : narration,
        ),
        journal: [
          ...afterComplete.journal,
          {
            eventId: event.id,
            createdAt: event.createdAt,
            kind: "scene_started",
            sceneKey: event.sceneKey,
            sceneOrder: event.sceneOrder,
          },
        ],
        activeScene: {
          sceneKey: event.sceneKey,
          sceneOrder: event.sceneOrder,
          imageUrl: event.imageUrl,
          text: event.text,
          textVisible: false,
          visibleTasks: [],
          visibleIllustrations: [],
        },
      };
    }
    case "scene_text_visibility":
      if (!state.activeScene) {
        return state;
      }
      return {
        ...state,
        activeScene: {
          ...state.activeScene,
          textVisible: event.visible,
        },
      };
    case "scene_task_visibility": {
      if (!state.activeScene) {
        return state;
      }

      const shown = state.activeScene.visibleTasks.find((task) => task.id === event.taskId);
      const visibleTasks = event.visible
        ? [
            ...state.activeScene.visibleTasks.filter(
              (task) => task.id !== event.taskId,
            ),
            {
              id: event.taskId,
              text: event.text,
              ...(event.options?.length ? { options: event.options } : {}),
              ...(event.heroSlotId ? { heroSlotId: event.heroSlotId } : {}),
              ...(shown?.chosenOption !== undefined ? { chosenOption: shown.chosenOption } : {}),
            },
          ]
        : state.activeScene.visibleTasks.filter(
            (task) => task.id !== event.taskId,
          );

      return {
        ...state,
        activeScene: {
          ...state.activeScene,
          visibleTasks,
        },
      };
    }
    case "task_way_chosen":
      if (!state.activeScene) {
        return state;
      }
      return {
        ...state,
        activeScene: {
          ...state.activeScene,
          visibleTasks: state.activeScene.visibleTasks.map((task) =>
            task.id === event.taskId ? { ...task, chosenOption: event.optionIndex } : task,
          ),
        },
      };
    case "scene_illustration_visibility": {
      if (!state.activeScene) {
        return state;
      }

      const visibleIllustrations = event.visible
        ? [
            ...state.activeScene.visibleIllustrations.filter(
              (item) => item.id !== event.illustrationId,
            ),
            { id: event.illustrationId, imageUrl: event.imageUrl },
          ]
        : state.activeScene.visibleIllustrations.filter(
            (item) => item.id !== event.illustrationId,
          );

      return {
        ...state,
        activeScene: {
          ...state.activeScene,
          visibleIllustrations,
        },
      };
    }
    case "scene_ended":
      return completeActiveScene(state);
    case "scene_broadcast": {
      const afterComplete = completeActiveScene(state);
      return {
        ...afterComplete,
        activeScene: {
          sceneKey: event.sceneKey ?? "",
          sceneOrder: event.sceneOrder ?? 0,
          imageUrl: event.imageUrl,
          text: event.text,
          textVisible: true,
          visibleTasks: event.playerTask
            ? [{ id: "legacy", text: event.playerTask }]
            : [],
          visibleIllustrations: [],
        },
      };
    }
    case "host_private_note":
      return {
        ...state,
        hostPrivateNotes: [...state.hostPrivateNotes, event.text],
      };
    case "session_ended":
      return { ...state, phase: "ENDED" };
    default:
      return applyGameStateEvent(state, event) ?? state;
  }
}
