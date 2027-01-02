"use client";

import { SessionScenePanel } from "@/components/bridge/session-scene-panel";
import {
  HostConsoleProvider,
  type HostConsoleValue,
} from "@/ecosystems/living-chronicles/components/console/console-context";
import { ConsoleBottomTabs, type ConsoleTab } from "@/ecosystems/living-chronicles/components/console/console-bottom-tabs";
import { FinalePanel } from "@/ecosystems/living-chronicles/components/console/finale-panel";
import { ForecastPanel } from "@/ecosystems/living-chronicles/components/console/forecast-panel";
import { NowCard } from "@/ecosystems/living-chronicles/components/console/now-card";
import { RollHelper } from "@/ecosystems/living-chronicles/components/console/roll-helper";
import { RollWindow } from "@/ecosystems/living-chronicles/components/console/roll-window";
import { StatePanel } from "@/ecosystems/living-chronicles/components/console/state-panel";
import { StateStrip } from "@/ecosystems/living-chronicles/components/console/state-strip";
import { TaskCards } from "@/ecosystems/living-chronicles/components/console/task-cards";
import { buildSceneStartedAction } from "@/ecosystems/living-chronicles/lib/console/console-actions";
import { buildConsoleScene } from "@/ecosystems/living-chronicles/lib/console/console-scene";
import { useCheckVerdict } from "@/ecosystems/living-chronicles/hooks/use-check-verdict";
import type { RunHostActions } from "@/ecosystems/living-chronicles/hooks/use-host-action-runner";
import { hasAddOn, isSceneOpen, listEchoes } from "@/session-engine/room-add-ons";
import { findSceneGameData } from "@/session-engine/room-game";
import type { RoomState } from "@/session-engine/room-events";
import type { SessionSceneData } from "@/types/session-scene";
import { useLocale, useTranslations } from "next-intl";
import { useMemo } from "react";

type SessionConsoleActiveProps = {
  room: RoomState;
  scenes: SessionSceneData[];
  run: RunHostActions;
  isBusy: boolean;
  bottomTabs: ConsoleTab[];
};

/** What to do now on the left, the scene to read on the right; on a phone one under the other. */
export function SessionConsoleActive({
  room,
  scenes,
  run,
  isBusy,
  bottomTabs,
}: SessionConsoleActiveProps) {
  const t = useTranslations("hostConsole.tabs");
  const locale = useLocale();
  const scene = useMemo(() => buildConsoleScene(room, scenes), [room, scenes]);
  const sceneKey = scene?.scene.sceneKey ?? null;
  const skippedGroups = useMemo(() => new Set(room.skippedGroups), [room.skippedGroups]);

  const dice = useCheckVerdict(room.lastVerdict);

  const value: HostConsoleValue = {
    room,
    scenes,
    scene,
    locale,
    run,
    isBusy,
    skippedGroups,
    unseenRollIds: dice.unseenIds,
    setGroupsSkipped: (groups, skipped) => {
      if (!sceneKey) return;
      void run(...groups.map((group) => ({ type: "group_skipped" as const, sceneKey, group, skipped })));
    },
  };

  const stateTab: ConsoleTab = {
    id: "state",
    label: t("state"),
    content: (
      <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
        <StatePanel />
        <ForecastPanel />
      </div>
    ),
  };

  return (
    <HostConsoleProvider value={value}>
      <div className="space-y-4">
        <StateStrip />
        <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <div className="flex min-w-0 flex-col gap-4">
            <NowCard />
            <TaskCards />
            {scene?.isFinalScene && room.game.endings.length > 0 ? <FinalePanel /> : null}
            <RollHelper />
          </div>
          <SessionScenePanel
            scenes={scenes}
            phase={room.phase}
            activeScene={room.activeScene}
            completedSceneKeys={room.completedSceneKeys}
            onHostAction={run}
            isBusy={isBusy}
            buildStartAction={(target) => buildSceneStartedAction(target, locale, listEchoes(room, target.sceneKey))}
            isSceneClosed={(target) => !isSceneOpen(room, target.sceneKey)}
            addsText={(target) =>
              hasAddOn(room.game, "ECHOES") &&
              Boolean(findSceneGameData(room.game, target.sceneKey)?.addOns?.echoes.length)
            }
          />
        </div>
        <ConsoleBottomTabs tabs={[stateTab, ...bottomTabs]} />
      </div>
      <RollWindow dice={dice} />
    </HostConsoleProvider>
  );
}
