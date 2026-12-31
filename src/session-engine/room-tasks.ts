import type { VisibleSceneTask } from "@/types/scene-play-state";
import { hasAddOn } from "./room-add-ons";
import { canHelp, claimedHeroSlotIds } from "./room-checks";
import type { RoomEventPayload, RoomState } from "./room-events";
import { findSceneGameData } from "./room-game";

/** True when one of the task's ways, or its decision, already has an outcome. */
export function isTaskSettled(state: RoomState, sceneKey: string, taskId: string): boolean {
  const scene = findSceneGameData(state.game, sceneKey);
  const key = scene?.tasks?.find((task) => task.id === taskId)?.key;
  if (!scene || !key) return false;
  const groups = scene.checks.filter((check) => check.taskKey === key).map((check) => check.group);
  return state.appliedOutcomes.some(
    (applied) => applied.sceneKey === sceneKey && (groups.length > 0 ? groups.includes(applied.group) : applied.group === key),
  );
}

/** With paired rolls only the task being rolled is closed for a choice, otherwise every task. */
function isBeingRolled(state: RoomState, sceneKey: string, taskId: string): boolean {
  const requests = [state.pendingCheck, state.pairedCheck].filter((request) => request !== null);
  if (!hasAddOn(state.game, "PAIR_TASKS")) return requests.length > 0;
  const scene = findSceneGameData(state.game, sceneKey);
  const key = scene?.tasks?.find((task) => task.id === taskId)?.key;
  return requests.some((request) => scene?.checks.find((check) => check.id === request.checkId)?.taskKey === key);
}

type TaskEventPlan = { ok: true; event: RoomEventPayload } | { ok: false; error: string };

function findOpenTask(state: RoomState, taskId: string): { sceneKey: string; task: VisibleSceneTask } | null {
  const scene = state.activeScene;
  const task = scene?.visibleTasks.find((item) => item.id === taskId);
  return state.phase === "ACTIVE" && scene && task ? { sceneKey: scene.sceneKey, task } : null;
}

/** A player picks how to do a task: their own, or one of a role nobody took. In a group task the pick is a vote. */
export function planTaskChoice(
  state: RoomState,
  playerId: string,
  taskId: string,
  optionIndex: number,
): TaskEventPlan {
  const open = findOpenTask(state, taskId);
  if (!open) return { ok: false, error: "Task is not open" };
  const { sceneKey, task } = open;
  if (!Number.isInteger(optionIndex) || !task.options?.[optionIndex]) return { ok: false, error: "Unknown option" };

  if (!task.heroSlotId && hasAddOn(state.game, "PHONE_HELP")) {
    return isTaskSettled(state, sceneKey, taskId)
      ? { ok: false, error: "Too late to choose" }
      : { ok: true, event: { type: "task_voted", taskId, optionIndex, playerId } };
  }

  const ownSlotId = state.players.find((player) => player.id === playerId)?.character?.heroSlotId;
  const isFree = task.heroSlotId !== undefined && !claimedHeroSlotIds(state).includes(task.heroSlotId);
  if (!isFree && (!ownSlotId || task.heroSlotId !== ownSlotId)) return { ok: false, error: "Not your task" };
  if (isBeingRolled(state, sceneKey, taskId) || isTaskSettled(state, sceneKey, taskId)) {
    return { ok: false, error: "Too late to choose" };
  }

  return { ok: true, event: { type: "task_way_chosen", taskId, optionIndex, playerId } };
}

/** A player offers to help with another hero's task; the host decides whether it counts. */
export function planHelpOffer(state: RoomState, playerId: string, taskId: string, offered: boolean): TaskEventPlan {
  const open = findOpenTask(state, taskId);
  if (!open || !hasAddOn(state.game, "PHONE_HELP")) return { ok: false, error: "Task is not open" };
  const { sceneKey, task } = open;
  const owner = state.players.find((player) => task.heroSlotId && player.character?.heroSlotId === task.heroSlotId);
  if (!task.heroSlotId || owner?.id === playerId) return { ok: false, error: "Not a task to help with" };
  if (isTaskSettled(state, sceneKey, taskId)) return { ok: false, error: "Too late to help" };
  if (offered && owner && !canHelp(state, owner.id, playerId)) {
    return { ok: false, error: "Heroes in conflict cannot help each other" };
  }
  return { ok: true, event: { type: "help_offered", taskId, playerId, offered } };
}
