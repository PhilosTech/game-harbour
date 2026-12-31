import type { RoomState } from "@/session-engine/room-events";
import type { ConsoleScene } from "./console-scene";
import { buildConsoleTasks, isTaskDone } from "./console-tasks";

export type NowStepId = "read" | "tasks" | "resolve" | "next";

export type NowStep = { id: NowStepId; done: boolean };

/** Guide steps for the active scene; nothing is blocked, the first undone step is highlighted. */
export function computeNowSteps(
  model: ConsoleScene,
  room: RoomState,
  skippedGroups: ReadonlySet<string>,
): NowStep[] {
  const active = room.activeScene;
  const hasText = Boolean(model.scene.contentRu.trim() || model.scene.contentEn.trim());

  return [
    { id: "read", done: !hasText || Boolean(active?.textVisible) },
    { id: "tasks", done: model.scene.tasks.length === 0 || (active?.visibleTasks.length ?? 0) > 0 },
    { id: "resolve", done: buildConsoleTasks(model).every((item) => isTaskDone(item, skippedGroups)) },
    { id: "next", done: false },
  ];
}
