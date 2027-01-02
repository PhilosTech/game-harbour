"use client";

import { useTranslations } from "next-intl";
import type { RollControls } from "@/ecosystems/living-chronicles/hooks/use-roll-helper";
import { hasSkill, skillLabel } from "@/ecosystems/living-chronicles/lib/console/console-dice";
import { heroSlotLabel, playerLabel } from "@/ecosystems/living-chronicles/lib/console/console-labels";
import { useHostConsole } from "./console-context";

/** The hero of the task is not at the table: who stands in and what the host can say about it. */
export function RollRoleNotice({ controls, isUnclaimedRole }: { controls: RollControls; isUnclaimedRole: boolean }) {
  const t = useTranslations("hostConsole.tasks");
  const { room, scene, locale } = useHostConsole();
  const { check, playerId, isSkill, preview } = controls;
  const player = room.players.find((item) => item.id === playerId);
  if (!check || !player || !isUnclaimedRole) return null;

  const role = heroSlotLabel(check.heroSlotId, room.lobby, locale) ?? "";
  const bonus = preview?.standInBonus ?? 0;
  const missingSkill =
    isSkill && check.requiredTag && !hasSkill(player, room.game, check.requiredTag) ? check.requiredTag : null;

  return (
    <div className="space-y-1 rounded-xl border border-amber-500/50 p-3 text-sm" role="note">
      <p>
        {t("unclaimedRole", { role, player: playerLabel(player, locale) })}
        {bonus > 0 ? ` ${t("standInBonus", { value: bonus })}` : null}
      </p>
      <p className="italic">{t(scene?.game?.hasPersonalEndings ? "standInSayWish" : "standInSay", { role, name: player.displayName })}</p>
      {missingSkill ? (
        <p className="text-amber-200">{t("harderSkill", { skill: skillLabel(room.game, missingSkill, locale) })}</p>
      ) : null}
    </div>
  );
}
