"use client";

import { useTranslations } from "next-intl";
import type { DiceReason } from "@/ecosystems/living-chronicles/game-state";
import { skillLabel } from "@/ecosystems/living-chronicles/lib/console/console-dice";
import { useHostConsole } from "./console-context";

/** "hindrance: no skill Tech, hazardous scene": the host's wording of why a die is in. */
export function useDiceReasons() {
  const t = useTranslations("diceSession.reasons");
  const { room, locale } = useHostConsole();
  return (reasons: DiceReason[], requiredTag?: string | null): string =>
    reasons
      .map((reason) => {
        if (reason !== "missing_tag") return t(reason);
        return requiredTag ? t("missing_tag", { skill: skillLabel(room.game, requiredTag, locale) }) : t("missingSkill");
      })
      .join(", ");
}
