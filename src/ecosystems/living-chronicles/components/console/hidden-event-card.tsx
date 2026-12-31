"use client";

import { useTranslations } from "next-intl";
import { formatEffect } from "@/ecosystems/living-chronicles/lib/console/console-labels";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import { canApplyHiddenRow, findHiddenTable } from "@/session-engine/room-hidden-event";
import { useFlagLabels, useHostConsole } from "./console-context";
import { buttonClass, primaryButtonClass } from "./console-styles";

/** The host's secret d12 for scenes with a table; nothing here reaches players. */
export function HiddenEventCard({ sceneKey }: { sceneKey: string }) {
  const t = useTranslations("diceSession.hidden");
  const { room, locale, run, isBusy } = useHostConsole();
  const flags = useFlagLabels();
  const table = findHiddenTable(room.game, sceneKey);
  if (!table) return null;

  // Only rolls of the current run of the scene.
  const start = room.journal.findLastIndex((entry) => entry.kind === "scene_started");
  const last = room.journal
    .slice(start + 1)
    .findLast((entry) => entry.kind === "hidden_rolled" && entry.sceneKey === sceneKey);
  const roll = last?.kind === "hidden_rolled" ? last : null;
  const rowIndex = roll?.rowIndex ?? null;
  const row = rowIndex === null ? null : table[rowIndex];
  const effects = row?.effects.map((effect) => formatEffect(effect, room.game, locale, flags)).join(", ");

  return (
    <div className="space-y-2 rounded-xl border border-border p-3 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className={buttonClass}
          disabled={isBusy}
          onClick={() => void run({ type: "hidden_rolled", sceneKey })}
        >
          {t("button")}
        </button>
        <span className="text-xs text-muted">{t("hint")}</span>
      </div>
      <div aria-live="polite" className="space-y-2">
        {roll ? (
          <>
            <p className="font-semibold">{t("result", { value: roll.value })}</p>
            <p>{row ? pickLocalizedGameText(locale, row.textRu, row.textEn) : t("noRow")}</p>
          </>
        ) : null}
        {rowIndex !== null && effects ? (
          canApplyHiddenRow(room.journal, sceneKey, rowIndex) ? (
            <button
              type="button"
              className={primaryButtonClass}
              disabled={isBusy}
              onClick={() => void run({ type: "hidden_applied", sceneKey, rowIndex })}
            >
              {t("apply", { effects })}
            </button>
          ) : (
            <p className="text-muted">{t("applied")}</p>
          )
        ) : null}
      </div>
    </div>
  );
}
