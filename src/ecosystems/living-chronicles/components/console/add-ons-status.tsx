"use client";

import { useTranslations } from "next-intl";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import { listFoundItems, listGoals } from "@/session-engine/room-add-ons";
import { useHostConsole } from "./console-context";
import { GoalsList } from "./goals-list";

/** What the group carries and what each hero is after; empty in a game without these add-ons. */
export function AddOnsStatus() {
  const t = useTranslations("addOns.console");
  const { room, locale } = useHostConsole();
  const items = listFoundItems(room).map(({ item, isUsed }) => {
    const label = pickLocalizedGameText(locale, item.labelRu, item.labelEn);
    return isUsed ? t("itemUsed", { item: label }) : label;
  });

  return (
    <>
      {items.length > 0 ? <p className="text-sm">{t("items", { items: items.join(", ") })}</p> : null}
      {listGoals(room).length > 0 ? (
        <details>
          <summary className="flex min-h-11 cursor-pointer items-center text-sm text-muted">{t("goalsSecret")}</summary>
          <GoalsList />
        </details>
      ) : null}
    </>
  );
}
