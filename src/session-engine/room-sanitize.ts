import type { VariableValues } from "@/ecosystems/living-chronicles/game-state";
import type { HeroSheet, RoomState } from "./room-events";
import { listFoundItems, listGoals } from "./room-add-ons";
import type { RoomGameData } from "./room-game";
import { buildStoryLog } from "./room-story-log";
import { findChangeableRoll, findPartnerId, findTaskTeam, isWayConfirmed, taskRollerId } from "./room-task-roll";
import { isTaskClosed } from "./room-tasks";

function sanitizeGameData(game: RoomGameData): RoomGameData {
  return {
    level: game.level,
    ...(game.addOns?.length ? { addOns: game.addOns } : {}),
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

function toPlayerTasks(state: RoomState, playerId?: string): RoomState["activeScene"] {
  const scene = state.activeScene;
  if (!scene) return null;
  return {
    ...scene,
    visibleTasks: scene.visibleTasks.map((fullTask) => {
      const { votes, optionIds: _hostOnly, chosenOption, ...task } = fullTask;
      const rollerId = taskRollerId(state, task);
      const isClosed = isTaskClosed(state, scene.sceneKey, task.id);
      const { helperIds, isGroupRoll } = findTaskTeam(state, scene.sceneKey, fullTask);
      const partnerId = findPartnerId(state, scene.sceneKey, task.id);
      const ownVote = playerId ? votes?.[playerId] : undefined;
      return {
        ...task,
        ...(rollerId ? { rollerId } : {}),
        ...(isClosed ? { isDone: true } : {}),
        ...(helperIds.length > 0 ? { helperIds } : {}),
        ...(isGroupRoll ? { isGroupRoll } : {}),
        ...(partnerId ? { partnerId } : {}),
        ...(playerId && !isClosed && findChangeableRoll(state, fullTask, playerId) ? { canChangeWay: true } : {}),
        ...(votes
          ? { voteCounts: task.options?.map((_, index) => Object.values(votes).filter((vote) => vote === index).length) }
          : {}),
        // Others learn about the choice only while it stands.
        ...(chosenOption !== undefined && (!rollerId || rollerId === playerId || isClosed || isWayConfirmed(state, fullTask))
          ? { chosenOption }
          : {}),
        ...(ownVote !== undefined ? { ownVote } : {}),
      };
    }),
  };
}

function buildHeroSheet(state: RoomState, playerId: string): HeroSheet | null {
  const slotId = state.players.find((player) => player.id === playerId)?.character?.heroSlotId;
  const slot = state.game.heroSlots.find((item) => item.id === slotId);
  if (!slot) return null;
  const { level, skillTags = [], relations = [] } = state.game;
  const goal = listGoals(state).find((item) => item.heroSlotId === slot.id)?.goal;
  return {
    ...(goal ? { goal: { textRu: goal.textRu, textEn: goal.textEn } } : {}),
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
    activeScene: toPlayerTasks(state, playerId),
    hostPrivateNotes: [],
    game: sanitizeGameData(state.game),
    variables: pickVisibleVariables(state),
    journal: [],
    appliedOutcomes: [],
    pendingCheck: null,
    pairedCheck: null,
    lastCheck: null,
    lastCheckEventId: null,
    narrations: state.narrations.filter((narration) => narration.visible),
    declaredEndingKey: null,
    autoShowTransition: false,
    skippedGroups: [],
    taskSetups: {},
    hostNotes: {},
    forecast: null,
    heroSheet: playerId ? buildHeroSheet(state, playerId) : null,
    inventory: listFoundItems(state).map(({ item: { key, labelRu, labelEn }, isUsed }) => ({ key, labelRu, labelEn, isUsed })),
    storyLog: buildStoryLog(state),
  };
}
