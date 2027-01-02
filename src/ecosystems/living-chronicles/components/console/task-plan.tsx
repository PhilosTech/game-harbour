"use client";

import { useTranslations } from "next-intl";
import type { RollControls } from "@/ecosystems/living-chronicles/hooks/use-roll-helper";
import { playerLabel } from "@/ecosystems/living-chronicles/lib/console/console-labels";
import type { ConsoleTask } from "@/ecosystems/living-chronicles/lib/console/console-tasks";
import { findPair, hasAddOn } from "@/session-engine/room-add-ons";
import { useHostConsole } from "./console-context";

type TaskPlanProps = {
  item: ConsoleTask;
  /** Absent for a task without dice. */
  controls?: RollControls;
};

/** What is going to happen in the task: who acts, who joins in and what the others can do. */
export function TaskPlan({ item, controls }: TaskPlanProps) {
  const t = useTranslations("hostConsole.plan");
  const { room, scene, locale } = useHostConsole();
  const { task, ways, groups } = item;
  if (!task || !scene) return null;

  const nameOf = (id: string) => {
    const player = room.players.find((entry) => entry.id === id);
    return player ? playerLabel(player, locale) : "";
  };
  const others = room.players.length - 1;
  const pair = findPair(room.game, scene.scene.sceneKey);
  const partnerIndex =
    task.key && pair.includes(task.key)
      ? scene.scene.tasks.findIndex((other) => other.key && other.key !== task.key && pair.includes(other.key))
      : -1;
  const choiceCount = ways.length || groups.reduce((count, group) => count + group.outcomes.length, 0);
  const canAdvise = !task.heroSlotId && choiceCount > 1;

  const lines = [
    controls?.playerId && controls.hasBoundRoller ? t("roller", { player: nameOf(controls.playerId) }) : null,
    controls ? null : groups.length > 0 ? t("noDice") : t("noDiceNoOutcome"),
    controls?.isGroupRoll && others > 0
      ? t("groupRoll")
      : controls && controls.helperIds.length > 0
        ? t("helpers", { players: controls.helperIds.map(nameOf).join(", ") })
        : null,
    partnerIndex >= 0 ? t("pair", { number: partnerIndex + 1 }) : null,
    hasAddOn(room.game, "PHONE_HELP") && (canAdvise || task.heroSlotId)
      ? others < 1
        ? t("alone")
        : canAdvise
          ? t("advice")
          : t("offers")
      : null,
  ].filter((line) => line !== null);

  return lines.length > 0 ? (
    <ul className="list-disc space-y-0.5 pl-5 text-sm text-muted">
      {lines.map((line) => (
        <li key={line}>{line}</li>
      ))}
    </ul>
  ) : null;
}
