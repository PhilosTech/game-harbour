"use client";

import { useTranslations } from "next-intl";
import type { TaskRollState } from "@/ecosystems/living-chronicles/hooks/use-task-roll";
import { formatEffect } from "@/ecosystems/living-chronicles/lib/console/console-labels";
import type { ConsoleTask } from "@/ecosystems/living-chronicles/lib/console/console-tasks";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import type { RoomOutcomeDefinition } from "@/session-engine/room-game";
import { useFlagLabels, useHostConsole } from "./console-context";
import { RollPreviewLine } from "./roll-preview-line";

type TaskWaysProps = {
  item: ConsoleTask;
  ways: TaskRollState["ways"];
};

/** What the player can choose, with the dice and the results only the host sees. */
export function TaskWays({ item, ways }: TaskWaysProps) {
  const t = useTranslations("hostConsole.tasks");
  const tr = useTranslations("hostConsole.roll");
  const { room, locale } = useHostConsole();
  const flags = useFlagLabels();

  const resultOf = ({ match }: RoomOutcomeDefinition) => {
    if (!match) return null;
    if ("result" in match) return match.result === "success" ? tr("success") : tr("failure");
    return match.min === match.max ? String(match.min) : `${match.min}-${match.max}`;
  };

  return (
    <div className="space-y-2">
      <p className="text-sm text-muted">{ways.length > 1 ? t("ways") : t("way")}</p>
      <ul className="space-y-2">
        {ways.map(({ way, draft, preview }) => {
          const outcomes = item.groups.find((group) => group.group === way.group)?.outcomes ?? [];
          return (
            <li
              key={way.id}
              className="space-y-2 rounded-xl border border-border p-3 text-sm"
            >
              <p className="font-semibold">
                {pickLocalizedGameText(locale, way.labelRu ?? "", way.labelEn ?? "") || t("wayUnnamed")}
              </p>
              <RollPreviewLine helper={{ ...draft, check: way, preview }} />
              <ul className="space-y-1 text-xs">
                {outcomes.map((outcome) => (
                  <li key={outcome.id}>
                    <span className="text-muted">{resultOf(outcome)}: </span>
                    {pickLocalizedGameText(locale, outcome.labelRu, outcome.labelEn)}
                    {outcome.effects.length > 0 ? (
                      <span className="text-muted">
                        {" "}
                        ({outcome.effects.map((effect) => formatEffect(effect, room.game, locale, flags)).join(", ")})
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
