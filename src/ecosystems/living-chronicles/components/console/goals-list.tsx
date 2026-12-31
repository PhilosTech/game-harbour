"use client";

import { useTranslations } from "next-intl";
import { buildNarrationAction, narrationIdFor } from "@/ecosystems/living-chronicles/lib/console/console-actions";
import { heroSlotLabel } from "@/ecosystems/living-chronicles/lib/console/console-labels";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import { listGoals, type GoalProgress } from "@/session-engine/room-add-ons";
import { useHostConsole } from "./console-context";
import { buttonClass, primaryButtonClass } from "./console-styles";

/** Personal goals; in the finale the host reveals them one by one. */
export function GoalsList({ canReveal = false }: { canReveal?: boolean }) {
  const t = useTranslations("addOns.console");
  const { room, locale, run, isBusy } = useHostConsole();
  const goals = listGoals(room);
  if (goals.length === 0) return null;

  const idOf = ({ goal }: GoalProgress) => narrationIdFor("personal", "goal", goal.role);
  const isShown = (item: GoalProgress) =>
    room.narrations.some((narration) => narration.narrationId === idOf(item) && narration.visible);
  // Both languages are stored at once, so the result is a sign, not a word.
  const reveal = ({ goal, heroSlotId, isMet }: GoalProgress, language: "ru" | "en") => {
    const text = language === "ru" ? goal.textRu : goal.textEn;
    return text ? `${heroSlotLabel(heroSlotId, room.lobby, language) ?? ""}\n\n${isMet ? "✓" : "✗"} ${text}` : "";
  };

  return (
    <section className="space-y-2">
      {canReveal ? <h3 className="text-sm text-muted">{t("goals")}</h3> : null}
      <ul className="space-y-2">
        {goals.map((item) => (
          <li key={item.goal.role} className="space-y-2 rounded-xl border border-border p-3 text-sm">
            <p>
              <span className="font-semibold">{heroSlotLabel(item.heroSlotId, room.lobby, locale)}: </span>
              {pickLocalizedGameText(locale, item.goal.textRu, item.goal.textEn)}
            </p>
            <p className={item.isMet ? "text-emerald-300" : "text-muted"}>{item.isMet ? t("goalMet") : t("goalNotMet")}</p>
            {canReveal ? (
              <button
                type="button"
                className={isShown(item) ? buttonClass : primaryButtonClass}
                disabled={isBusy}
                onClick={() =>
                  void run(buildNarrationAction("personal", idOf(item), reveal(item, "ru"), reveal(item, "en"), !isShown(item)))
                }
              >
                {isShown(item) ? t("goalHide") : t("goalShow")}
              </button>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
