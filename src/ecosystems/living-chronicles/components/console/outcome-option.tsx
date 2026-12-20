"use client";

import { useTranslations } from "next-intl";
import { formatEffect } from "@/ecosystems/living-chronicles/lib/console/console-labels";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import type { RoomOutcomeDefinition } from "@/session-engine/room-game";
import { useFlagLabels, useHostConsole } from "./console-context";
import { badgeClass, limitBadgeClass } from "./console-styles";

type OutcomeOptionProps = {
  outcome: RoomOutcomeDefinition;
  isSuggested: boolean;
  /** Variables this outcome would push past min/max from the current state. */
  atLimit: string[];
  disabled: boolean;
  onApply: () => void;
};

export function OutcomeOption({ outcome, isSuggested, atLimit, disabled, onApply }: OutcomeOptionProps) {
  const t = useTranslations("hostConsole.outcomes");
  const { room, locale } = useHostConsole();
  const flags = useFlagLabels();
  const transition = pickLocalizedGameText(locale, outcome.textRu ?? "", outcome.textEn ?? "");
  const effects = outcome.effects.map((effect) => formatEffect(effect, room.game, locale, flags));

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onApply}
      className={`block min-h-11 w-full space-y-1 rounded-xl border p-3 text-left text-sm hover:border-accent focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-50 ${
        isSuggested ? "border-accent bg-accent/10" : "border-border"
      }`}
    >
      <span className="flex flex-wrap items-center gap-2">
        <span className="font-semibold">{pickLocalizedGameText(locale, outcome.labelRu, outcome.labelEn)}</span>
        {isSuggested ? <span className={`${badgeClass} bg-accent/30`}>{t("suggested")}</span> : null}
        {atLimit.length > 0 ? <span className={limitBadgeClass}>{t("atLimit")}</span> : null}
      </span>
      <span className="block text-xs text-muted">{effects.length > 0 ? effects.join(", ") : t("noEffects")}</span>
      <span className="block line-clamp-2 text-xs italic text-muted">{transition || t("noTransition")}</span>
    </button>
  );
}
