import type { RoomEventPayload, RoomState } from "./room-events";
import { findSceneGameData } from "./room-game";
import { claimedHeroSlotIds } from "./room-checks";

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

type TaskChoicePlan = { ok: true; event: RoomEventPayload } | { ok: false; error: string };

/** A player picks how to do a task: their own, or one of a role nobody took. */
export function planTaskChoice(
  state: RoomState,
  playerId: string,
  taskId: string,
  optionIndex: number,
): TaskChoicePlan {
  const scene = state.activeScene;
  const task = scene?.visibleTasks.find((item) => item.id === taskId);
  if (state.phase !== "ACTIVE" || !scene || !task) return { ok: false, error: "Task is not open" };
  if (!Number.isInteger(optionIndex) || !task.options?.[optionIndex]) return { ok: false, error: "Unknown option" };

  const ownSlotId = state.players.find((player) => player.id === playerId)?.character?.heroSlotId;
  const isFree = task.heroSlotId !== undefined && !claimedHeroSlotIds(state).includes(task.heroSlotId);
  if (!isFree && (!ownSlotId || task.heroSlotId !== ownSlotId)) return { ok: false, error: "Not your task" };
  if (state.pendingCheck || isTaskSettled(state, scene.sceneKey, taskId)) return { ok: false, error: "Too late to choose" };

  return { ok: true, event: { type: "task_way_chosen", taskId, optionIndex, playerId } };
}
