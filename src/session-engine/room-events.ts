import type {
  LobbyHeroSlotSnapshot,
  LobbyTraitSnapshot,
  PlayerCharacterSnapshot,
} from "@/types/character";
import type { ActiveSceneState } from "@/types/scene-play-state";
import type {
  CheckRequest,
  CheckRoll,
  CheckVerdict,
  Effect,
  EndingForecast,
  HostNotesState,
  PlayerCheckPrompt,
  RelationKind,
  VariableValue,
  VariableValues,
} from "@/ecosystems/living-chronicles/game-state";
import type { TaskRollSetup } from "./room-host-action-schema";
import { createEmptyRoomGameData, type RoomGameData, type RoomSkillTag } from "./room-game";

export type SessionPhase = "LOBBY" | "ACTIVE" | "ENDED";

export type LobbySetupSnapshot = {
  heroSlots: LobbyHeroSlotSnapshot[];
  traits: LobbyTraitSnapshot[];
  traitPointsPerStat: number;
};

export type PlayerSnapshot = {
  id: string;
  displayName: string;
  character: PlayerCharacterSnapshot | null;
};

export type RoomEventPayload =
  | { type: "player_joined"; player: PlayerSnapshot }
  | { type: "player_left"; playerId: string }
  | { type: "session_started" }
  | {
      type: "scene_started";
      sceneKey: string;
      sceneOrder: number;
      text: string;
      imageUrl?: string;
    }
  | { type: "scene_text_visibility"; visible: boolean }
  | {
      type: "scene_task_visibility";
      taskId: string;
      text: string;
      /** Ways to do the task, already in the host's language. */
      options?: string[];
      /** Checks behind `options`; absent for a decision without dice. */
      optionIds?: string[];
      heroSlotId?: string | null;
      visible: boolean;
    }
  | { type: "task_prepared"; taskId: string; setup: TaskRollSetup }
  | { type: "task_way_chosen"; taskId: string; optionIndex: number; playerId: string }
  | { type: "task_voted"; taskId: string; optionIndex: number; playerId: string }
  | { type: "help_offered"; taskId: string; playerId: string; offered: boolean }
  | {
      type: "scene_illustration_visibility";
      illustrationId: string;
      imageUrl: string;
      visible: boolean;
    }
  | { type: "scene_ended"; sceneKey: string }
  | {
      type: "scene_broadcast";
      text: string;
      imageUrl?: string;
      playerTask?: string;
      sceneKey?: string;
      sceneOrder?: number;
    }
  | { type: "host_private_note"; text: string }
  | { type: "session_ended" }
  /** `alongside`: a second hero rolls at the same time, the pending request stays. */
  | { type: "check_requested"; request: CheckRequest; alongside?: boolean }
  | { type: "check_cancelled"; requestId: string }
  | { type: "check_rolled"; check: CheckRoll }
  | { type: "check_verdict"; verdict: CheckVerdict }
  | { type: "hidden_rolled"; sceneKey: string; value: number; rowIndex: number | null }
  | { type: "hidden_applied"; sceneKey: string; rowIndex: number; effects: Effect[] }
  | { type: "twist_applied"; sceneKey: string; effects: Effect[] }
  | {
      type: "outcome_applied";
      sceneKey: string;
      outcomeId: string;
      group: string;
      // Copied from the template so later template edits do not rewrite the past.
      labelRu: string;
      labelEn: string;
      effects: Effect[];
      checkEventId?: string;
    }
  | { type: "event_undone"; eventId: string }
  | {
      type: "variable_adjusted";
      key: string;
      value: VariableValue;
      reason?: string;
    }
  | {
      type: "narration_visibility";
      narrationId: string;
      kind: NarrationKind;
      textRu: string;
      textEn: string;
      visible: boolean;
    }
  | { type: "ending_declared"; endingKey: string; manual: boolean }
  | { type: "host_preferences_updated"; autoShowTransition: boolean }
  | { type: "group_skipped"; sceneKey: string; group: string; skipped: boolean }
  | { type: "host_notes_updated"; notes: HostNotesState };

export type LocalizedText = { textRu: string; textEn: string };

export type InventoryItem = { key: string; labelRu: string; labelEn: string; isUsed: boolean };

/** A consequence the host has shown, kept for the players to reread. */
export type StoryLogEntry = LocalizedText & { id: string; sceneOrder: number };

export type NarrationKind = "transition" | "ending" | "personal" | "alternative";

export type Narration = {
  narrationId: string;
  kind: NarrationKind;
  textRu: string;
  textEn: string;
  visible: boolean;
};

export type AppliedOutcome = {
  eventId: string;
  sceneKey: string;
  group: string;
  outcomeId: string;
};

type JournalBase = { eventId: string; createdAt: string };

export type JournalEntry = JournalBase &
  (
    | { kind: "scene_started"; sceneKey: string; sceneOrder: number }
    | { kind: "check_rolled"; check: CheckRoll }
    | { kind: "check_cancelled"; requestId: string }
    | {
        kind: "outcome_applied";
        sceneKey: string;
        outcomeId: string;
        group: string;
        labelRu: string;
        labelEn: string;
        effects: Effect[];
        checkEventId: string | null;
        atLimit: string[];
        undone: boolean;
      }
    | {
        kind: "variable_adjusted";
        key: string;
        value: VariableValue;
        reason: string | null;
        atLimit: string[];
        undone: boolean;
      }
    | { kind: "hidden_rolled"; sceneKey: string; value: number; rowIndex: number | null }
    | {
        kind: "hidden_applied";
        sceneKey: string;
        rowIndex: number;
        effects: Effect[];
        atLimit: string[];
        undone: boolean;
      }
    | { kind: "twist_applied"; sceneKey: string; effects: Effect[]; atLimit: string[]; undone: boolean }
    | { kind: "event_undone"; targetEventId: string }
    | { kind: "ending_declared"; endingKey: string; manual: boolean }
  );

export type PersistedRoomEvent = RoomEventPayload & {
  id: string;
  createdAt: string;
};

/** A player's own skills and relations; never broadcast to the whole room. */
export type HeroSheet = {
  goal?: LocalizedText;
  skills: RoomSkillTag[];
  relations: { heroSlotId: string; kind: RelationKind; noteRu: string; noteEn: string }[];
};

export type RoomState = {
  sessionId: string;
  roomCode: string;
  gameTitleRu: string;
  gameTitleEn: string;
  phase: SessionPhase;
  players: PlayerSnapshot[];
  lobby: LobbySetupSnapshot;
  activeScene: ActiveSceneState | null;
  completedSceneKeys: string[];
  hostPrivateNotes: string[];
  /** Host: full template data; players: visible variable definitions only. */
  game: RoomGameData;
  /** Host: all variables; players: only `visibleToPlayers` ones. */
  variables: VariableValues;
  journal: JournalEntry[];
  appliedOutcomes: AppliedOutcome[];
  /** Host only; players get `checkPrompt` instead. */
  pendingCheck: CheckRequest | null;
  checkPrompt: PlayerCheckPrompt | null;
  /** The second of two simultaneous rolls; becomes the pending one when the first is made. */
  pairedCheck: CheckRequest | null;
  pairedPrompt: PlayerCheckPrompt | null;
  lastCheck: CheckRoll | null;
  lastCheckEventId: string | null;
  lastVerdict: CheckVerdict | null;
  narrations: Narration[];
  declaredEndingKey: string | null;
  autoShowTransition: boolean;
  /** Outcome groups and checks the host skipped in the active scene. */
  skippedGroups: string[];
  /** Host only: roll conditions by task id for the active scene. */
  taskSetups: Record<string, TaskRollSetup>;
  hostNotes: HostNotesState;
  forecast: EndingForecast | null;
  /** Filled only in the state sent to one player. */
  heroSheet: HeroSheet | null;
  /** Filled only in the state sent to players; the host derives it. */
  inventory: InventoryItem[];
  /** Filled only in the state sent to players. */
  storyLog: StoryLogEntry[];
};

/** Sent only to the host channel; everything else is broadcast to the whole room. */
export const HOST_ONLY_EVENT_TYPES = new Set<RoomEventPayload["type"]>([
  "host_private_note",
  "check_requested",
  "check_cancelled",
  "check_rolled",
  "hidden_rolled",
  "hidden_applied",
  "twist_applied",
  "outcome_applied",
  "event_undone",
  "variable_adjusted",
  "ending_declared",
  "host_preferences_updated",
  "group_skipped",
  "task_prepared",
  "host_notes_updated",
]);

export function createInitialRoomState(
  sessionId: string,
  roomCode: string,
  gameTitleRu = "",
  gameTitleEn = "",
): RoomState {
  return {
    sessionId,
    roomCode,
    gameTitleRu,
    gameTitleEn,
    phase: "LOBBY",
    players: [],
    lobby: {
      heroSlots: [],
      traits: [],
      traitPointsPerStat: 3,
    },
    activeScene: null,
    completedSceneKeys: [],
    hostPrivateNotes: [],
    game: createEmptyRoomGameData(),
    variables: {},
    journal: [],
    appliedOutcomes: [],
    pendingCheck: null,
    checkPrompt: null,
    pairedCheck: null,
    pairedPrompt: null,
    lastCheck: null,
    lastCheckEventId: null,
    lastVerdict: null,
    narrations: [],
    declaredEndingKey: null,
    autoShowTransition: false,
    skippedGroups: [],
    taskSetups: {},
    hostNotes: {},
    forecast: null,
    heroSheet: null,
    inventory: [],
    storyLog: [],
  };
}
