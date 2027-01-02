"use client";

import { useState } from "react";
import { autoOpenTaskIds, taskPhase, type ConsoleTask } from "@/ecosystems/living-chronicles/lib/console/console-tasks";
import { useHostConsole } from "./console-context";

/** Which task cards are open. The host's own choice holds until the task moves on to its next phase. */
export function useOpenTasks(items: ConsoleTask[]) {
  const { room, scene, skippedGroups } = useHostConsole();
  const [chosen, setChosen] = useState<Record<string, boolean>>({});
  const autoOpen = autoOpenTaskIds(items, room, skippedGroups);
  const keyOf = (item: ConsoleTask) => [scene?.scene.sceneKey, item.id, taskPhase(item, room, skippedGroups)].join(":");
  const isOpen = (item: ConsoleTask) => chosen[keyOf(item)] ?? autoOpen.has(item.id);

  return {
    isOpen,
    toggle: (item: ConsoleTask) => setChosen((current) => ({ ...current, [keyOf(item)]: !isOpen(item) })),
  };
}
