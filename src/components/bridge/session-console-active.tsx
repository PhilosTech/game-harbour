"use client";

import { SessionScenePanel } from "@/components/bridge/session-scene-panel";
import {
  HostConsoleProvider,
  type HostConsoleValue,
} from "@/ecosystems/living-chronicles/components/console/console-context";
import { ConsoleBottomTabs, type ConsoleTab } from "@/ecosystems/living-chronicles/components/console/console-bottom-tabs";
import { ForecastPanel } from "@/ecosystems/living-chronicles/components/console/forecast-panel";
import { NowCard } from "@/ecosystems/living-chronicles/components/console/now-card";
import { RollHelper } from "@/ecosystems/living-chronicles/components/console/roll-helper";
import { StatePanel } from "@/ecosystems/living-chronicles/components/console/state-panel";
import { TaskCards } from "@/ecosystems/living-chronicles/components/console/task-cards";
import { buildSceneStartedAction } from "@/ecosystems/living-chronicles/lib/console/console-actions";
import { buildConsoleScene } from "@/ecosystems/living-chronicles/lib/console/console-scene";
import type { RunHostActions } from "@/ecosystems/living-chronicles/hooks/use-host-action-runner";
import { hasAddOn, isSceneOpen, listEchoes } from "@/session-engine/room-add-ons";
import { findSceneGameData } from "@/session-engine/room-game";
import type { RoomState } from "@/session-engine/room-events";
import type { HostAction } from "@/session-engine/room-host-action-schema";
import type { SessionSceneData } from "@/types/session-scene";
import { useLocale } from "next-intl";
import { useMemo } from "react";

type SessionConsoleActiveProps = {
  room: RoomState;
  scenes: SessionSceneData[];
  run: RunHostActions;
  isBusy: boolean;
  onHostAction: (event: HostAction) => Promise<unknown>;
  /** Dice without any effect on the game. */
  bottomTabs: ConsoleTab[];
};

/**
 * Laptop (xl, 1280+): three columns - now + tasks | scene + extra rolls | state + forecast.
 * Tablet (md, 768+): two columns - the first two stacked | state + forecast. Phone: one column.
 */
export function SessionConsoleActive({
  room,
  scenes,
  run,
  isBusy,
  onHostAction,
  bottomTabs,
}: SessionConsoleActiveProps) {
  const locale = useLocale();
  const scene = useMemo(() => buildConsoleScene(room, scenes), [room, scenes]);
  const sceneKey = scene?.scene.sceneKey ?? null;
  const skippedGroups = useMemo(() => new Set(room.skippedGroups), [room.skippedGroups]);

  const value: HostConsoleValue = {
    room,
    scenes,
    scene,
    locale,
    run,
    isBusy,
    skippedGroups,
    setGroupsSkipped: (groups, skipped) => {
      if (!sceneKey) return;
      void run(...groups.map((group) => ({ type: "group_skipped" as const, sceneKey, group, skipped })));
    },
  };

  return (
    <HostConsoleProvider value={value}>
      <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
        <div className="flex flex-col gap-4 xl:col-span-2 xl:grid xl:grid-cols-2 xl:items-start">
          <div className="flex flex-col gap-4">
            <NowCard />
            <TaskCards />
          </div>
          <div className="flex flex-col gap-4">
            <SessionScenePanel
              scenes={scenes}
              phase={room.phase}
              activeScene={room.activeScene}
              onHostAction={onHostAction}
              buildStartAction={(target) => buildSceneStartedAction(target, locale, listEchoes(room, target.sceneKey))}
              isSceneClosed={(target) => !room.completedSceneKeys.includes(target.sceneKey) && !isSceneOpen(room, target.sceneKey)}
              addsText={(target) =>
                hasAddOn(room.game, "ECHOES") &&
                Boolean(findSceneGameData(room.game, target.sceneKey)?.addOns?.echoes.length)
              }
            />
            <RollHelper />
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
