"use client";

import { useTranslations } from "next-intl";
import type { RollControls } from "@/ecosystems/living-chronicles/hooks/use-roll-helper";
import { hasSkill, skillLabel, sortRollers } from "@/ecosystems/living-chronicles/lib/console/console-dice";
import { playerLabel } from "@/ecosystems/living-chronicles/lib/console/console-labels";
import { useHostConsole } from "./console-context";
import { selectClass } from "./console-styles";

/** Who rolls (or leads a group roll), best suited first. */
export function RollerSelect({ helper, label }: { helper: RollControls; label?: string }) {
  const t = useTranslations("hostConsole.roll");
  const tDice = useTranslations("diceSession.roll");
  const { room, locale } = useHostConsole();
  const requiredTag = helper.isSkill ? (helper.check?.requiredTag ?? null) : null;

  return (
    <div className="space-y-1">
      <label className="block space-y-1 text-sm">
        <span className="text-muted">{helper.isGroupRoll ? t("leader") : (label ?? t("roller"))}</span>
        <select
          className={selectClass}
          value={helper.playerId ?? ""}
          onChange={(event) => helper.setPlayerId(event.target.value)}
        >
          {sortRollers(room.players, room.game, requiredTag, helper.traitKey).map((player) => (
            <option key={player.id} value={player.id}>
              {requiredTag && hasSkill(player, room.game, requiredTag)
                ? tDice("rollerWithSkill", { player: playerLabel(player, locale) })
                : playerLabel(player, locale)}
            </option>
          ))}
        </select>
      </label>
      {requiredTag ? (
        <p className="text-sm text-muted">
          {tDice("requiredSkill", { skill: skillLabel(room.game, requiredTag, locale) })}
        </p>
      ) : null}
    </div>
  );
}
