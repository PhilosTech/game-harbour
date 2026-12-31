"use client";

import { useLocale, useTranslations } from "next-intl";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import type { HeroSheet } from "@/session-engine/room-events";
import type { LobbyHeroSlotSnapshot } from "@/types/character";

type HeroSheetBlockProps = {
  sheet: HeroSheet;
  /** Names of the heroes on the other side of each relation. */
  heroSlots: LobbyHeroSlotSnapshot[];
};

/** The player's own skills and relations, to play them out. */
export function HeroSheetBlock({ sheet, heroSlots }: HeroSheetBlockProps) {
  const t = useTranslations("diceSession.player");
  const tAddOns = useTranslations("addOns.player");
  const locale = useLocale();

  return (
    <>
      {sheet.goal ? (
        <div className="space-y-1">
          <p className="text-xs font-medium text-muted">{tAddOns("goal")}</p>
          <p className="rounded-lg border border-accent/50 bg-background px-3 py-1.5">
            {pickLocalizedGameText(locale, sheet.goal.textRu, sheet.goal.textEn)}
          </p>
        </div>
      ) : null}
      {sheet.skills.length > 0 ? (
        <div className="space-y-1">
          <p className="text-xs font-medium text-muted">{t("skills")}</p>
          <ul className="flex flex-wrap gap-1">
            {sheet.skills.map((skill) => (
              <li key={skill.key} className="rounded-lg border border-border bg-background px-3 py-1">
                {pickLocalizedGameText(locale, skill.labelRu, skill.labelEn)}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {sheet.relations.length > 0 ? (
        <div className="space-y-1">
          <p className="text-xs font-medium text-muted">{t("relations")}</p>
          <ul className="space-y-1">
            {sheet.relations.map((relation) => {
              const other = heroSlots.find((slot) => slot.id === relation.heroSlotId);
              const note = pickLocalizedGameText(locale, relation.noteRu, relation.noteEn);
              return (
                <li key={relation.heroSlotId} className="rounded-lg border border-border bg-background px-3 py-1.5">
                  <p className="font-medium">
                    {relation.kind === "BOND" ? t("bond") : t("conflict")}
                    {other ? `: ${pickLocalizedGameText(locale, other.labelRu, other.labelEn)}` : ""}
                  </p>
                  {note ? <p className="text-muted">{note}</p> : null}
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </>
  );
}
