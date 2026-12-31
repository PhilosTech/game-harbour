"use client";

import { useTranslations } from "next-intl";
import { buildNarrationAction } from "@/ecosystems/living-chronicles/lib/console/console-actions";
import { heroSlotLabel } from "@/ecosystems/living-chronicles/lib/console/console-labels";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import { listPersonalEndings, type PersonalEnding } from "@/session-engine/room-outcomes";
import { useHostConsole } from "./console-context";
import { buttonClass, primaryButtonClass } from "./console-styles";

function withHero(hero: string | null, text: string | null): string {
  return text?.trim() ? [hero, text].filter(Boolean).join("\n\n") : "";
}

/** Read after the shared epilogue, one hero at a time. */
export function PersonalEndings() {
  const t = useTranslations("hostConsole.finale");
  const { room, locale, run, isBusy } = useHostConsole();
  const endings = listPersonalEndings(room);
  if (endings.length === 0) return null;

  const isShown = ({ narrationId }: PersonalEnding) =>
    room.narrations.some((item) => item.narrationId === narrationId && item.visible);
  const toggle = (ending: PersonalEnding) => {
    const { narrationId, heroSlotId, outcome } = ending;
    void run(
      buildNarrationAction(
        "personal",
        narrationId,
        withHero(heroSlotLabel(heroSlotId, room.lobby, "ru"), outcome.textRu),
        withHero(heroSlotLabel(heroSlotId, room.lobby, "en"), outcome.textEn),
        !isShown(ending),
      ),
    );
  };

  return (
    <section className="space-y-2">
      <h3 className="text-sm text-muted">{t("personal")}</h3>
      <ul className="space-y-2">
        {endings.map((ending) => (
          <li key={ending.narrationId} className="space-y-2 rounded-xl border border-border p-3">
            <h4 className="font-semibold">{heroSlotLabel(ending.heroSlotId, room.lobby, locale) ?? t("group")}</h4>
            <p className="whitespace-pre-wrap text-base leading-relaxed">
              {pickLocalizedGameText(locale, ending.outcome.textRu ?? "", ending.outcome.textEn ?? "")}
            </p>
            <button
              type="button"
              className={isShown(ending) ? buttonClass : primaryButtonClass}
              disabled={isBusy}
              onClick={() => toggle(ending)}
            >
              {isShown(ending) ? t("hide") : t("show")}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
