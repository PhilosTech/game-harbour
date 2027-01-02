import type { VisibleSceneTask } from "@/types/scene-play-state";
import { hasAddOn } from "./room-add-ons";
import { canHelp, planError, type PlanResult } from "./room-checks";
import type { RoomEventPayload, RoomState } from "./room-events";
import { findSceneGameData } from "./room-game";
import { findChangeableRoll, isWayConfirmed, planWayRoll, taskRollerId } from "./room-task-roll";

/** True when one of the task's ways, or its decision, already has an outcome, or the host skipped them all. */
export function isTaskClosed(state: RoomState, sceneKey: string, taskId: string): boolean {
  const scene = findSceneGameData(state.game, sceneKey);
  const key = scene?.tasks?.find((task) => task.id === taskId)?.key;
  if (!scene || !key) return false;
  const ways = scene.checks.filter((check) => check.taskKey === key).map((check) => check.group);
  const groups = ways.length > 0 ? ways : [key];
  return (
    groups.every((group) => state.skippedGroups.includes(group)) ||
    state.appliedOutcomes.some((applied) => applied.sceneKey === sceneKey && groups.includes(applied.group))
  );
}

type TaskEventPlan = { ok: true; event: RoomEventPayload } | { ok: false; error: string };

function findOpenTask(state: RoomState, taskId: string): { sceneKey: string; task: VisibleSceneTask } | null {
  const scene = state.activeScene;
  const task = scene?.visibleTasks.find((item) => item.id === taskId);
  return state.phase === "ACTIVE" && scene && task ? { sceneKey: scene.sceneKey, task } : null;
}

/**
 * The hero of the task (or the one the host picked) confirms a way and gets the roll. Anyone may take
 * the task of a role nobody has. In a group task the others can only vote.
 */
export function planTaskChoice(
  state: RoomState,
  playerId: string,
  taskId: string,
  optionIndex: number,
  newId: () => string,
): PlanResult {
  const open = findOpenTask(state, taskId);
  if (!open) return planError("Task is not open");
  const { sceneKey, task } = open;
  if (!Number.isInteger(optionIndex) || task.options?.[optionIndex] === undefined) return planError("Unknown option");
  if (isTaskClosed(state, sceneKey, taskId)) return planError("Too late to choose");

  const rollerId = taskRollerId(state, task);
  const isChooser = rollerId ? rollerId === playerId : task.heroSlotId !== undefined;
  if (isChooser) return planWayRoll(state, sceneKey, task, optionIndex, playerId, newId);
  if (!task.heroSlotId && hasAddOn(state.game, "PHONE_HELP")) {
    if (isWayConfirmed(state, task)) return planError("Too late to advise");
    return { ok: true, events: [{ type: "task_voted", taskId, optionIndex, playerId }] };
  }
  return planError("Not your task");
}

/** The player changes their mind before the roll: the roll is called off and the ways are open again. */
export function planWayChange(state: RoomState, playerId: string, taskId: string): PlanResult {
  const open = findOpenTask(state, taskId);
  if (!open) return planError("Task is not open");
  const request = findChangeableRoll(state, open.task, playerId);
  if (!request || isTaskClosed(state, open.sceneKey, taskId)) return planError("Too late to change");
  return { ok: true, events: [{ type: "check_cancelled", requestId: request.requestId }] };
}

/** A player offers to help with another hero's task; the host decides whether it counts. */
export function planHelpOffer(state: RoomState, playerId: string, taskId: string, offered: boolean): TaskEventPlan {
  const open = findOpenTask(state, taskId);
  if (!open || !hasAddOn(state.game, "PHONE_HELP")) return { ok: false, error: "Task is not open" };
  const { sceneKey, task } = open;
  const owner = state.players.find((player) => task.heroSlotId && player.character?.heroSlotId === task.heroSlotId);
  if (!task.heroSlotId || owner?.id === playerId) return { ok: false, error: "Not a task to help with" };
  if (isTaskClosed(state, sceneKey, taskId) || (offered && isWayConfirmed(state, task))) {
    return { ok: false, error: "Too late to help" };
  }
  if (offered && owner && !canHelp(state, owner.id, playerId)) {
    return { ok: false, error: "Heroes in conflict cannot help each other" };
  }
  return { ok: true, event: { type: "help_offered", taskId, playerId, offered } };
}
