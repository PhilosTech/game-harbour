"use client";

import type { SectionId } from "@/ecosystems/living-chronicles/game-check/sections";
import type { EditorGame } from "@/ecosystems/living-chronicles/types/editor-game";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import { useLocale, useTranslations } from "next-intl";

/** One line about what is saved in a block. */
export function useSectionSummary(game: EditorGame) {
  const t = useTranslations("stages.summary");
  const te = useTranslations("gameEditor.levels");
  const locale = useLocale();
  const { heroSlots, traits, scenes, gameState, dice, generationSettings, addOns } = game;

  return (id: SectionId): string => {
    switch (id) {
      case "details":
        return pickLocalizedGameText(locale, game.titleRu, game.titleEn);
      case "heroes":
        if (heroSlots.length === 0 && traits.length === 0) return "";
        return t(game.isWithoutRoles ? "withoutRoles" : "heroes", { heroes: heroSlots.length, traits: traits.length });
      case "settings":
        if (!dice.level) return "";
        return t("settings", {
          level: te(`${dice.level}.title`),
          scenes: generationSettings.sceneCount,
          minutes: generationSettings.durationMinutes,
        });
      case "generate":
        return "";
      case "scenes":
        return t("scenes", { count: scenes.length });
      case "state":
        return t("state", { variables: gameState.variables.length, endings: gameState.endings.length });
      case "dice":
        return t("dice", { count: dice.skills.length });
      case "addOns":
        return t("addOns", { count: addOns.addOns.length });
    }
  };
}
