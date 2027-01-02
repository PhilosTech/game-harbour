"use client";

import type { VisibleSceneTask } from "@/types/scene-play-state";
import { useMemo, useState } from "react";

// Role binding is optional: tasks without heroSlotId keep the host's order.
export type PlayerStageTask = VisibleSceneTask & { heroSlotId?: string | null };

export type SortedStageTask = PlayerStageTask & { isOwn: boolean };

export function sortTasksOwnFirst(
  tasks: PlayerStageTask[],
  ownHeroSlotId?: string,
  playerId?: string,
): SortedStageTask[] {
  const marked = tasks.map((task) => ({
    ...task,
    isOwn: task.rollerId ? task.rollerId === playerId : Boolean(ownHeroSlotId && task.heroSlotId === ownHeroSlotId),
  }));
  return [
    ...marked.filter((task) => task.isOwn && !task.isDone),
    ...marked.filter((task) => !task.isOwn && !task.isDone),
    ...marked.filter((task) => task.isDone),
  ];
}

export function useTaskSheet(tasks: PlayerStageTask[], ownHeroSlotId?: string, playerId?: string) {
  const sortedTasks = useMemo(
    () => sortTasksOwnFirst(tasks, ownHeroSlotId, playerId),
    [tasks, ownHeroSlotId, playerId],
  );
  const [isExpanded, setIsExpanded] = useState(true);
  const [seenCount, setSeenCount] = useState(tasks.length);

  // A newly revealed task re-opens the sheet so the player notices it.
  if (tasks.length !== seenCount) {
    setSeenCount(tasks.length);
    if (tasks.length > seenCount) {
      setIsExpanded(true);
    }
  }

  return {
    sortedTasks,
    isExpanded,
    toggle: () => setIsExpanded((value) => !value),
  };
}
