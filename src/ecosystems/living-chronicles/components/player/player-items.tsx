"use client";

import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import type { InventoryItem } from "@/session-engine/room-events";
import { useLocale, useTranslations } from "next-intl";

/** Things the group has found, under the game state. */
export function PlayerItems({ items, isOnImage }: { items: InventoryItem[]; isOnImage: boolean }) {
  const t = useTranslations("addOns.player");
  const locale = useLocale();
  if (items.length === 0) return null;

  return (
    <section aria-label={t("items")} className="relative z-20 shrink-0 px-4 pb-1">
      <ul className="flex gap-2 overflow-x-auto overscroll-x-contain pb-1 [scrollbar-width:none]">
        {items.map((item) => (
          <li
            key={item.key}
            className={`shrink-0 rounded-full border px-3 py-1 text-sm ${
              isOnImage ? "border-white/20 bg-black/45 text-white backdrop-blur-sm" : "border-border bg-card"
            } ${item.isUsed ? "line-through opacity-60" : ""}`}
          >
            {pickLocalizedGameText(locale, item.labelRu, item.labelEn)}
            {item.isUsed ? <span className="sr-only"> ({t("itemUsed")})</span> : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
