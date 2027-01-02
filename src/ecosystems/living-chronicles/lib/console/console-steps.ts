import type { RoomState } from "@/session-engine/room-events";
import type { ConsoleScene } from "./console-scene";
import { buildConsoleTasks, isTaskDone } from "./console-tasks";

export type NowStepId = "read" | "tasks" | "next";

export type NowStep = { id: NowStepId; done: boolean };

/** How many of the scene's tasks have an outcome or were skipped. */
export function countDoneTasks(model: ConsoleScene, skippedGroups: ReadonlySet<string>) {
  const items = buildConsoleTasks(model);
  return { done: items.filter((item) => isTaskDone(item, skippedGroups)).length, total: items.length };
}

/** Guide steps for the active scene; nothing is blocked, the first undone step is highlighted. */
export function computeNowSteps(
  model: ConsoleScene,
  room: RoomState,
  skippedGroups: ReadonlySet<string>,
): NowStep[] {
  const active = room.activeScene;
  const hasText = Boolean(model.scene.contentRu.trim() || model.scene.contentEn.trim());
  const { done, total } = countDoneTasks(model, skippedGroups);

  return [
    { id: "read", done: !hasText || Boolean(active?.textVisible || active?.wasTextShown) },
    ...(total > 0 ? [{ id: "tasks" as const, done: done === total }] : []),
    { id: "next", done: false },
  ];
}
