"use client";

import type { Narration } from "@/session-engine/room-events";
import type { ActiveSceneState } from "@/types/scene-play-state";
import { useState } from "react";
import {
  collectMainTextItems,
  nextShownOrder,
  type MainTextItem,
} from "./main-text-slot";

/** The latest text the host has shown: scene text, transition, ending or alternative. */
export function useMainTextSlot(
  activeScene: ActiveSceneState | null,
  narrations: Narration[],
  locale: string,
): MainTextItem | null {
  const items = collectMainTextItems(activeScene, narrations, locale);
  const visibleKey = items.map((item) => item.id).join("\n");
  const [tracked, setTracked] = useState({ key: "", order: [] as string[] });

  let order = tracked.order;
  if (tracked.key !== visibleKey) {
    order = nextShownOrder(
      tracked.order,
      items.map((item) => item.id),
    );
    // Derived-state update during render: the show order depends on the previous order.
    setTracked({ key: visibleKey, order });
  }

  const topId = order.at(-1);
  return items.find((item) => item.id === topId) ?? null;
}
