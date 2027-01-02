"use client";

import { useTranslations } from "next-intl";
import type { RollControls } from "@/ecosystems/living-chronicles/hooks/use-roll-helper";
import { playerLabel } from "@/ecosystems/living-chronicles/lib/console/console-labels";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import { ITEM_DC_BONUS, listFoundItems } from "@/session-engine/room-add-ons";
import { useHostConsole } from "./console-context";
import { buttonClass } from "./console-styles";

const pressedClass = `${buttonClass} border-accent bg-accent/15`;

type RollAddOnsProps = {
  helper: RollControls;
  /** Players who offered to help from their phones. */
  offeredIds: string[];
  itemKey: string | null;
  onItemChange: (itemKey: string | null) => void;
};

/** Offers of help and found items; the host decides which of them count. */
export function RollAddOns({ helper, offeredIds, itemKey, onItemChange }: RollAddOnsProps) {
  const t = useTranslations("addOns.console");
  const { room, locale } = useHostConsole();
  if (!helper.isSkill) return null;
  const offers = room.players.filter((player) => offeredIds.includes(player.id) && player.id !== helper.playerId);
  const items = listFoundItems(room).filter(({ isUsed }) => !isUsed);
  if (offers.length === 0 && items.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {offers.map((player) => {
        const isOn = helper.helperIds.includes(player.id);
        return (
          <button
            key={player.id}
            type="button"
            aria-pressed={isOn}
            className={isOn ? pressedClass : buttonClass}
            onClick={() => helper.toggleHelper(player.id)}
          >
            {t(isOn ? "helpAccepted" : "helpOffer", { player: playerLabel(player, locale) })}
          </button>
        );
      })}
      {items.map(({ item }) => {
        const isOn = itemKey === item.key;
        return (
          <button
            key={item.key}
            type="button"
            aria-pressed={isOn}
            className={isOn ? pressedClass : buttonClass}
            onClick={() => onItemChange(isOn ? null : item.key)}
          >
            {t("useItem", { item: pickLocalizedGameText(locale, item.labelRu, item.labelEn), value: ITEM_DC_BONUS })}
          </button>
        );
      })}
    </div>
  );
}
