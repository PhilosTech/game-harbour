"use client";

import { useTranslations } from "next-intl";
import { formatEffect } from "@/ecosystems/living-chronicles/lib/console/console-labels";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import { findCostlySuccess } from "@/session-engine/room-costly-success";
import { useFlagLabels, useHostConsole } from "./console-context";
import { buttonClass } from "./console-styles";

/** After a near miss: the host may offer the success for one step of a counter. */
export function CostlySuccessOffer({ eventId }: { eventId: string }) {
  const t = useTranslations("addOns.console");
  const { room, locale, run, isBusy } = useHostConsole();
  const flags = useFlagLabels();
  const offer = findCostlySuccess(room, eventId);
  if (!offer) return null;

  return (
    <div className="space-y-2 rounded-xl border border-amber-500/50 p-3 text-sm">
      <p>{t("costlyHint", { outcome: pickLocalizedGameText(locale, offer.success.labelRu, offer.success.labelEn) })}</p>
      <div className="flex flex-wrap gap-2">
        {offer.prices.map((price) => (
          <button
            key={price.variableKey}
            type="button"
            className={buttonClass}
            disabled={isBusy}
            onClick={() => void run({ type: "costly_success", eventId, variableKey: price.variableKey })}
          >
            {t("costlyPrice", { price: formatEffect(price, room.game, locale, flags) })}
          </button>
        ))}
      </div>
    </div>
  );
}
