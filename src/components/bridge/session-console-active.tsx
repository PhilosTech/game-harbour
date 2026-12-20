"use client";

import { SessionScenePanel } from "@/components/bridge/session-scene-panel";
import {
  HostConsoleProvider,
  type HostConsoleValue,
} from "@/ecosystems/living-chronicles/components/console/console-context";
import { ConsoleBottomTabs, type ConsoleTab } from "@/ecosystems/living-chronicles/components/console/console-bottom-tabs";
import { ForecastPanel } from "@/ecosystems/living-chronicles/components/console/forecast-panel";
import { NowCard } from "@/ecosystems/living-chronicles/components/console/now-card";
import { OutcomeGroups } from "@/ecosystems/living-chronicles/components/console/outcome-groups";
import { RollHelper } from "@/ecosystems/living-chronicles/components/console/roll-helper";
import { StatePanel } from "@/ecosystems/living-chronicles/components/console/state-panel";
import { buildConsoleScene } from "@/ecosystems/living-chronicles/lib/console/console-scene";
import type { RunHostActions } from "@/ecosystems/living-chronicles/hooks/use-host-action-runner";
import type { RoomState } from "@/session-engine/room-events";
import type { HostAction } from "@/session-engine/room-host-action-schema";
import type { SessionSceneData } from "@/types/session-scene";
import { useLocale } from "next-intl";
import { useMemo, useState, type ReactNode } from "react";

type SessionConsoleActiveProps = {
  room: RoomState;
  scenes: SessionSceneData[];
  run: RunHostActions;
  isBusy: boolean;
  onHostAction: (event: HostAction) => Promise<unknown>;
  /** Free dice roll, kept from the pre-stage-1 console. */
  freeDice: ReactNode;
  bottomTabs: ConsoleTab[];
};

/**
 * Laptop (xl, 1280+): three columns - now + outcomes | roll + scene | state + forecast.
 * Tablet (md, 768+): two columns - the first two stacked | state + forecast. Phone: one column.
 */
export function SessionConsoleActive({
  room,
  scenes,
  run,
  isBusy,
  onHostAction,
  freeDice,
  bottomTabs,
}: SessionConsoleActiveProps) {
  const locale = useLocale();
  const scene = useMemo(() => buildConsoleScene(room, scenes), [room, scenes]);
  const sceneKey = scene?.scene.sceneKey ?? null;
  // Skips are a local host choice for the current scene only.
  const [skipped, setSkipped] = useState<{ sceneKey: string | null; groups: Set<string> }>({
    sceneKey: null,
    groups: new Set(),
  });
  const skippedGroups = skipped.sceneKey === sceneKey ? skipped.groups : new Set<string>();

  const value: HostConsoleValue = {
    room,
    scenes,
    scene,
    locale,
    run,
    isBusy,
    skippedGroups,
    toggleSkippedGroup: (group) => {
      const next = new Set(skippedGroups);
      if (next.has(group)) next.delete(group);
      else next.add(group);
      setSkipped({ sceneKey, groups: next });
    },
  };

  return (
    <HostConsoleProvider value={value}>
      <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
        <div className="flex flex-col gap-4 xl:col-span-2 xl:grid xl:grid-cols-2 xl:items-start">
          <div className="flex flex-col gap-4">
            <NowCard />
            <OutcomeGroups />
          </div>
          <div className="flex flex-col gap-4">
            <RollHelper />
            {freeDice}
            <SessionScenePanel
              scenes={scenes}
              phase={room.phase}
              activeScene={room.activeScene}
              onHostAction={onHostAction}
            />
          </div>
        </div>
        <div className="flex flex-col gap-4">
          <StatePanel />
          <ForecastPanel />
        </div>
      </div>
      <div className="mt-4">
        <ConsoleBottomTabs tabs={bottomTabs} />
      </div>
    </HostConsoleProvider>
  );
}
