"use client";

import { useTranslations } from "next-intl";
import { createContext, useContext, type ReactNode } from "react";
import type { FlagLabels } from "@/ecosystems/living-chronicles/lib/console/console-labels";
import type { RunHostActions } from "@/ecosystems/living-chronicles/hooks/use-host-action-runner";
import type { ConsoleScene } from "@/ecosystems/living-chronicles/lib/console/console-scene";
import type { RoomState } from "@/session-engine/room-events";
import type { SessionSceneData } from "@/types/session-scene";

export type HostConsoleValue = {
  room: RoomState;
  scenes: SessionSceneData[];
  /** Null until the host starts a scene. */
  scene: ConsoleScene | null;
  locale: string;
  run: RunHostActions;
  isBusy: boolean;
  /** Outcome groups and role checks the host chose to skip in this scene. */
  skippedGroups: ReadonlySet<string>;
  setGroupsSkipped: (groups: string[], skipped: boolean) => void;
  /** Request ids of the rolls whose dice are still on the move: their results stay covered. */
  unseenRollIds: readonly string[];
};

const HostConsoleContext = createContext<HostConsoleValue | null>(null);

export function HostConsoleProvider({ value, children }: { value: HostConsoleValue; children: ReactNode }) {
  return <HostConsoleContext.Provider value={value}>{children}</HostConsoleContext.Provider>;
}

export function useHostConsole(): HostConsoleValue {
  const value = useContext(HostConsoleContext);
  if (!value) throw new Error("useHostConsole must be used inside HostConsoleProvider");
  return value;
}

/** Labels for FLAG values in effects, conditions and the state panel. */
export function useFlagLabels(): FlagLabels {
  const t = useTranslations("hostConsole.state");
  return { on: t("flagOn"), off: t("flagOff") };
}
