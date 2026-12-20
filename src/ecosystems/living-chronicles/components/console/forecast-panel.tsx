"use client";

import { useTranslations } from "next-intl";
import { endingTitle, formatMissing } from "@/ecosystems/living-chronicles/lib/console/console-labels";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import { useFlagLabels, useHostConsole } from "./console-context";
import { ConsolePanel } from "./console-panel";
import { FinalePanel } from "./finale-panel";

/** Distance to each ending mid-game; at the last scene it turns into the finale. */
export function ForecastPanel() {
  const t = useTranslations("hostConsole.forecast");
  const { room, scene, locale } = useHostConsole();
  const flags = useFlagLabels();
  const forecast = room.forecast;

  if (scene?.isFinalScene && room.game.endings.length > 0) return <FinalePanel />;

  const ending = (key: string | null) => room.game.endings.find((item) => item.key === key);
  const title = (key: string | null) => {
    const found = ending(key);
    return found ? endingTitle(found, locale) : "";
  };
  const leading = ending(forecast?.leadingKey ?? null);

  return (
    <ConsolePanel id="console-forecast" title={t("title")}>
      {!forecast || room.game.endings.length === 0 ? (
        <p className="text-sm text-muted">{t("noEndings")}</p>
      ) : (
        <>
          {leading ? (
            <div className="space-y-1 rounded-xl bg-background/40 p-3">
              <p className="text-xs uppercase tracking-wide text-muted">{t("leading")}</p>
              <p className="font-semibold">{title(leading.key)}</p>
              {leading.leaningRu || leading.leaningEn ? (
                <p className="text-sm italic">{pickLocalizedGameText(locale, leading.leaningRu ?? "", leading.leaningEn ?? "")}</p>
              ) : null}
            </div>
          ) : null}
          <details className="group">
            <summary className="flex min-h-11 cursor-pointer items-center text-sm text-accent">{t("allEndings")}</summary>
            <ul className="space-y-2 text-sm">
              {forecast.endings.map((progress) => (
                <li key={progress.key} className="rounded-xl border border-border p-2">
                  <p className="font-medium">{title(progress.key)}</p>
                  <p className={progress.satisfied ? "text-emerald-300" : "text-muted"}>
                    {progress.satisfied
                      ? t("reached")
                      : t("missing", {
                          items: progress.missing
                            .map((item) => formatMissing(item.condition, item.delta, room.game, locale, flags))
                            .join(", "),
                        })}
                  </p>
                </li>
              ))}
            </ul>
          </details>
          {forecast.fallbackKey ? (
            <p className="text-sm text-muted">{t("fallback", { title: title(forecast.fallbackKey) })}</p>
          ) : null}
        </>
      )}
    </ConsolePanel>
  );
}
