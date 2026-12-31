"use client";

import { useTranslations } from "next-intl";
import { STRENGTH_TRAIT_PREFIX } from "@/ecosystems/living-chronicles/game-state";
import type { RollHelperState } from "@/ecosystems/living-chronicles/hooks/use-roll-helper";
import { hasSkill, skillLabel } from "@/ecosystems/living-chronicles/lib/console/console-dice";
import { heroSlotLabel, playerLabel } from "@/ecosystems/living-chronicles/lib/console/console-labels";
import { useHostConsole } from "./console-context";

/** The hero of the task is not at the table: who is suggested instead and what is harder for them. */
export function RollRoleNotice({ helper }: { helper: RollHelperState }) {
  const t = useTranslations("hostConsole.tasks");
  const { room, locale } = useHostConsole();
  const { check } = helper;
  const player = room.players.find((item) => item.id === helper.playerId);
  if (!check || !player || !helper.isUnclaimedRole) return null;

  const harder: string[] = [];
  if (check.traitKey?.startsWith(STRENGTH_TRAIT_PREFIX)) harder.push(t("harderStrength"));
  if (check.requiredTag && !hasSkill(player, room.game, check.requiredTag)) {
    harder.push(t("harderSkill", { skill: skillLabel(room.game, check.requiredTag, locale) }));
  }

  return (
    <div className="rounded-xl border border-amber-500/50 p-3 text-sm" role="note">
      <p>
        {t("unclaimedRole", {
          role: heroSlotLabel(check.heroSlotId, room.lobby, locale) ?? "",
          player: playerLabel(player, locale),
        })}
      </p>
      <p className="text-amber-200">{harder.length > 0 ? harder.join(" ") : t("harderNothing")}</p>
    </div>
  );
}
