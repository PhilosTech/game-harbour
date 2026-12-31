"use client";

import { useTranslations } from "next-intl";
import { evaluateEnding, resolveFinalEnding } from "@/ecosystems/living-chronicles/game-state";
import { formatMissing } from "@/ecosystems/living-chronicles/lib/console/console-labels";
import { useFlagLabels, useHostConsole } from "./console-context";
import { ConsolePanel } from "./console-panel";
import { EndingNarrationCard } from "./ending-narration-card";
import { GoalsList } from "./goals-list";
import { PersonalEndings } from "./personal-endings";

/** Last scene only: the ending the group reached, the heroes' personal endings and every alternative and what it needed. */
export function FinalePanel() {
  const t = useTranslations("hostConsole.finale");
  const { room, locale } = useHostConsole();
  const flags = useFlagLabels();
  const endings = [...room.game.endings].sort((a, b) => a.order - b.order);
  const declared = endings.find((ending) => ending.key === room.declaredEndingKey);
  const resolvedKey = resolveFinalEnding(endings, room.variables)?.key ?? null;
  const final = declared ?? endings.find((ending) => ending.key === resolvedKey);
  const isManual = Boolean(declared && declared.key !== resolvedKey);
  const alternatives = endings.filter((ending) => ending.key !== final?.key);

  return (
    <ConsolePanel id="console-finale" title={t("title")}>
      {final ? (
        <EndingNarrationCard
          ending={final}
          kind="ending"
          heading={t("yours")}
          note={isManual ? t("manual") : null}
          declareOnShow={room.declaredEndingKey !== final.key}
        />
      ) : null}
      <PersonalEndings />
      <GoalsList canReveal />
      {alternatives.length > 0 ? (
        <div className="space-y-2">
          <h3 className="text-sm text-muted">{t("alternatives")}</h3>
          {alternatives.map((ending) => {
            const missing = ending.isFallback ? [] : evaluateEnding(ending, room.variables).missing;
            return (
              <EndingNarrationCard
                key={ending.key}
                ending={ending}
                kind="alternative"
                note={
                  missing.length > 0
                    ? t("needed", {
                        items: missing.map((item) => formatMissing(item.condition, item.delta, room.game, locale, flags)).join(", "),
                      })
                    : null
                }
              />
            );
          })}
        </div>
      ) : null}
    </ConsolePanel>
  );
}
