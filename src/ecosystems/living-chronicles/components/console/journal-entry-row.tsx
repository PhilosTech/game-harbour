"use client";

import { useTranslations } from "next-intl";
import {
  endingTitle,
  formatEffect,
  formatVariableValue,
  playerLabel,
  variableLabel,
} from "@/ecosystems/living-chronicles/lib/console/console-labels";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import type { JournalEntry } from "@/session-engine/room-events";
import { findHiddenTable } from "@/session-engine/room-hidden-event";
import { useFlagLabels, useHostConsole } from "./console-context";
import { buttonClass, limitBadgeClass } from "./console-styles";
import { useRollBreakdown } from "./roll-result";

/** One journal line; outcomes and manual fixes carry "at limit", "undone" and an undo button. */
export function JournalEntryRow({ entry }: { entry: JournalEntry }) {
  const t = useTranslations("hostConsole.journal");
  const tOutcomes = useTranslations("hostConsole.outcomes");
  const tDice = useTranslations("diceSession.hidden");
  const tAddOns = useTranslations("addOns.console");
  const { room, locale, run, isBusy } = useHostConsole();
  const flags = useFlagLabels();
  const breakdown = useRollBreakdown();

  const describe = (item: JournalEntry): string => {
    switch (item.kind) {
      case "scene_started":
        return t("sceneStarted", { order: item.sceneOrder });
      case "check_rolled":
        return `${playerLabel(room.players.find((player) => player.id === item.check.playerId), locale)}: ${breakdown(item.check)}`;
      case "check_cancelled":
        return t("cancelled");
      case "outcome_applied": {
        const effects = item.effects.map((effect) => formatEffect(effect, room.game, locale, flags)).join(", ");
        const label = pickLocalizedGameText(locale, item.labelRu, item.labelEn);
        return effects ? t("outcome", { label: `${label} (${effects})` }) : t("outcome", { label });
      }
      case "variable_adjusted": {
        const definition = room.game.variables.find((variable) => variable.key === item.key);
        return t("adjusted", {
          label: variableLabel(definition, item.key, locale),
          value: formatVariableValue(definition, item.value, locale, flags),
        });
      }
      case "hidden_rolled": {
        const row = item.rowIndex === null ? undefined : findHiddenTable(room.game, item.sceneKey)?.[item.rowIndex];
        const text = row ? pickLocalizedGameText(locale, row.textRu, row.textEn) : "";
        return tDice("journalRolled", { value: item.value, text });
      }
      case "hidden_applied": {
        const effects = item.effects.map((effect) => formatEffect(effect, room.game, locale, flags)).join(", ");
        return tDice("journalApplied", { effects });
      }
      case "twist_applied": {
        const effects = item.effects.map((effect) => formatEffect(effect, room.game, locale, flags)).join(", ");
        return effects ? `${tAddOns("twistTitle")}: ${effects}` : tAddOns("twistTitle");
      }
      case "event_undone": {
        const target = room.journal.find((other) => other.eventId === item.targetEventId);
        return t("undoneEvent", { label: target ? describe(target) : "" });
      }
      case "ending_declared": {
        const ending = room.game.endings.find((candidate) => candidate.key === item.endingKey);
        const title = ending ? endingTitle(ending, locale) : item.endingKey;
        return item.manual ? t("endingManual", { title }) : t("ending", { title });
      }
    }
  };

  const isUndoable =
    entry.kind === "outcome_applied" ||
    entry.kind === "variable_adjusted" ||
    entry.kind === "hidden_applied" ||
    entry.kind === "twist_applied";
  const undone = isUndoable && entry.undone;
  const atLimit = isUndoable ? entry.atLimit : [];

  return (
    <li className="flex flex-wrap items-center gap-2 py-1 text-sm">
      <span className={`min-w-0 flex-1 ${undone ? "text-muted line-through" : ""}`}>{describe(entry)}</span>
      {atLimit.length > 0 ? <span className={limitBadgeClass}>{tOutcomes("atLimit")}</span> : null}
      {undone ? <span className="text-xs text-muted">{t("undone")}</span> : null}
      {isUndoable && !undone ? (
        <button
          type="button"
          className={`${buttonClass} text-xs`}
          disabled={isBusy}
          onClick={() => void run({ type: "event_undone", eventId: entry.eventId })}
        >
          {t("undo")}
        </button>
      ) : null}
    </li>
  );
}
