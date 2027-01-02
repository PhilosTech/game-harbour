"use client";

import { useTranslations } from "next-intl";
import type { CheckRoll } from "@/ecosystems/living-chronicles/game-state";
import { formatSigned as signed } from "@/ecosystems/living-chronicles/lib/console/console-labels";
import { findSceneGameData } from "@/session-engine/room-game";
import { useHostConsole } from "./console-context";
import { useDiceReasons } from "./use-dice-reasons";

export function useRequiredTagOf() {
  const { room } = useHostConsole();
  // A roll does not keep its check id: name the skill only when the group needs exactly one.
  return (check: CheckRoll): string | null => {
    const checks = findSceneGameData(room.game, check.sceneKey)?.checks ?? [];
    const tags = new Set(checks.flatMap((item) => (item.group === check.group && item.requiredTag ? [item.requiredTag] : [])));
    return tags.size === 1 ? [...tags][0] : null;
  };
}

export type RollPart = { id: string; label: string; value: string };

/** What the total is made of, line by line: the main die first, then everything added to it. */
export function useRollParts() {
  const t = useTranslations("hostConsole.roll.parts");
  const describeReasons = useDiceReasons();
  const requiredTagOf = useRequiredTagOf();

  return (check: CheckRoll): RollPart[] => {
    const { bonus, hindrance } = check;
    const isStrengthDie = bonus?.reasons.includes("strength") ?? false;
    const parts: RollPart[] = [{ id: "main", label: t("main", { sides: check.sides }), value: String(check.natural) }];
    const add = (id: string, label: string, value: number) => parts.push({ id, label, value: signed(value) });

    if (bonus) {
      const reasons = describeReasons(bonus.reasons);
      const named = isStrengthDie && check.traitLabel ? `${reasons} «${check.traitLabel}»` : reasons;
      add("bonus", t("bonus", { sides: bonus.sides, reasons: named }), bonus.value);
    }
    if (hindrance) {
      const reasons = describeReasons(hindrance.reasons, requiredTagOf(check));
      add("hindrance", t("hindrance", { sides: hindrance.sides, reasons }), -hindrance.value);
    }
    if (check.traitLabel && !isStrengthDie && check.traitValue !== 0) add("trait", check.traitLabel, check.traitValue);
    if (check.helpBonus) add("help", t("help"), check.helpBonus);
    if (check.standInBonus) add("standIn", t("standIn"), check.standInBonus);
    if (check.weaknessPenalty) add("weakness", t("weakness"), -check.weaknessPenalty);
    return parts;
  };
}
