"use client";

import { useTranslations } from "next-intl";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import { useHostConsole } from "./console-context";
import { ConsolePanel } from "./console-panel";
import { buttonClass } from "./console-styles";
import { VariableControl } from "./variable-control";

export function StatePanel() {
  const t = useTranslations("hostConsole.state");
  const { room, locale, run, isBusy } = useHostConsole();
  const variables = [...room.game.variables].sort((a, b) => a.order - b.order);
  const lastOutcome = [...room.journal]
    .reverse()
    .find((entry) => entry.kind === "outcome_applied" && !entry.undone);

  return (
    <ConsolePanel id="console-state" title={t("title")}>
      {variables.length === 0 ? (
        <p className="text-sm text-muted">{t("empty")}</p>
      ) : (
        <ul className="space-y-3">
          {variables.map((definition) => (
            <li key={definition.key}>
              <VariableControl definition={definition} />
            </li>
          ))}
        </ul>
      )}
      {lastOutcome?.kind === "outcome_applied" ? (
        <button
          type="button"
          className={`${buttonClass} w-full`}
          disabled={isBusy}
          onClick={() => void run({ type: "event_undone", eventId: lastOutcome.eventId })}
        >
          {t("undoLastOutcome", { label: pickLocalizedGameText(locale, lastOutcome.labelRu, lastOutcome.labelEn) })}
        </button>
      ) : null}
    </ConsolePanel>
  );
}
