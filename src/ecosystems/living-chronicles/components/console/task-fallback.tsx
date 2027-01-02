"use client";

import { ChevronMark } from "@/components/shared/chevron-mark";
import { useTranslations } from "next-intl";
import type { TaskRollState } from "@/ecosystems/living-chronicles/hooks/use-task-roll";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import { useHostConsole } from "./console-context";
import { buttonClass, summaryClass } from "./console-styles";

type TaskFallbackProps = {
  ways: TaskRollState["ways"];
  /** The roll has no task on the phones, so the host asks for it. */
  isHostLed: boolean;
};

/** For a player without a working phone: the host taps the way they name and the dice are rolled here. */
export function TaskFallback({ ways, isHostLed }: TaskFallbackProps) {
  const t = useTranslations("hostConsole.tasks");
  const tr = useTranslations("hostConsole.roll");
  const { locale, run, isBusy } = useHostConsole();

  return (
    <details open={isHostLed}>
      <summary className={summaryClass}>
        {isHostLed ? t("askForRoll") : t("noPhone")}
        <ChevronMark />
      </summary>
      <div className="space-y-2">
        {isHostLed ? null : <p className="text-sm text-muted">{t("noPhoneHint")}</p>}
        {ways.map(({ way, draft }) => (
          <div key={way.id} className="flex flex-wrap items-center gap-2 text-sm">
            <span className="min-w-0 flex-1">
              {pickLocalizedGameText(locale, way.labelRu ?? "", way.labelEn ?? "") || t("wayUnnamed")}
            </span>
            {[...(isHostLed ? [false] : []), true].map((rolledByHost) => (
              <button
                key={String(rolledByHost)}
                type="button"
                className={buttonClass}
                disabled={isBusy}
                onClick={() => void run({ type: "check_requested", request: { ...draft, rolledByHost } })}
              >
                {rolledByHost ? tr("rollForPlayer") : tr("request")}
              </button>
            ))}
          </div>
        ))}
      </div>
    </details>
  );
}
