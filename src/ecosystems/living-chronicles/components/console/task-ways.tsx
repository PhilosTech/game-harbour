"use client";

import { useTranslations } from "next-intl";
import { useId } from "react";
import type { CheckDefinition } from "@/ecosystems/living-chronicles/game-state";
import { formatEffect, traitLabelFor } from "@/ecosystems/living-chronicles/lib/console/console-labels";
import type { ConsoleTask } from "@/ecosystems/living-chronicles/lib/console/console-tasks";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import type { RoomOutcomeDefinition } from "@/session-engine/room-game";
import { useFlagLabels, useHostConsole } from "./console-context";

type TaskWaysProps = {
  item: ConsoleTask;
  selectedId: string;
  /** The way the player tapped on the phone. */
  chosenId?: string | null;
  onSelect: (checkId: string) => void;
};

/** Ways to do the task with their dice and what each result leads to. */
export function TaskWays({ item, selectedId, chosenId, onSelect }: TaskWaysProps) {
  const t = useTranslations("hostConsole.tasks");
  const tr = useTranslations("hostConsole.roll");
  const name = useId();
  const { room, locale } = useHostConsole();
  const flags = useFlagLabels();

  const describe = (way: CheckDefinition) =>
    [
      `d${way.die}`,
      traitLabelFor(way.traitKey, room.game, room.lobby, locale),
      way.dc !== null ? tr("dcShort", { dc: way.dc }) : null,
    ]
      .filter(Boolean)
      .join(" · ");
  const resultOf = ({ match }: RoomOutcomeDefinition) => {
    if (!match) return null;
    if ("result" in match) return match.result === "success" ? tr("success") : tr("failure");
    return match.min === match.max ? String(match.min) : `${match.min}-${match.max}`;
  };

  return (
    <fieldset className="space-y-2">
      <legend className="mb-1 text-sm text-muted">{item.ways.length > 1 ? t("ways") : t("way")}</legend>
      {item.ways.map((way) => {
        const isSelected = way.id === selectedId;
        const outcomes = item.groups.find((group) => group.group === way.group)?.outcomes ?? [];
        return (
          <label
            key={way.id}
            className={`block cursor-pointer rounded-xl border p-3 text-sm ${isSelected ? "border-accent bg-accent/10" : "border-border"}`}
          >
            <span className="flex min-h-6 items-center gap-3">
              <input
                type="radio"
                name={name}
                className="h-5 w-5 shrink-0 accent-[var(--accent)]"
                checked={isSelected}
                onChange={() => onSelect(way.id)}
              />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">
                  {pickLocalizedGameText(locale, way.labelRu ?? "", way.labelEn ?? "") || t("wayUnnamed")}
                </span>
                <span className="block text-xs text-muted">{describe(way)}</span>
                {way.id === chosenId ? <span className="block text-xs text-emerald-300">{t("playerChose")}</span> : null}
              </span>
            </span>
            <span className="mt-2 block space-y-1 text-xs">
              {outcomes.map((outcome) => (
                <span key={outcome.id} className="block">
                  <span className="text-muted">{resultOf(outcome)}: </span>
                  {pickLocalizedGameText(locale, outcome.labelRu, outcome.labelEn)}
                  {outcome.effects.length > 0 ? (
                    <span className="text-muted">
                      {" "}
                      ({outcome.effects.map((effect) => formatEffect(effect, room.game, locale, flags)).join(", ")})
                    </span>
                  ) : null}
                </span>
              ))}
            </span>
          </label>
        );
      })}
    </fieldset>
  );
}
