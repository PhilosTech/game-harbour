"use client";

import { useTranslations } from "next-intl";
import type { RollHelperState } from "@/ecosystems/living-chronicles/hooks/use-roll-helper";
import {
  hasSkill,
  relationKindBetween,
  skillLabel,
  sortRollers,
} from "@/ecosystems/living-chronicles/lib/console/console-dice";
import { playerLabel } from "@/ecosystems/living-chronicles/lib/console/console-labels";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import { useHostConsole } from "./console-context";
import { selectClass } from "./console-styles";

const checkboxRowClass = "flex min-h-11 cursor-pointer items-center gap-3 text-sm";
const checkboxClass = "h-5 w-5 shrink-0 accent-[var(--accent)]";

/** Roller (or group leader), helpers and the weakness switch. */
export function RollParticipants({ helper }: { helper: RollHelperState }) {
  const t = useTranslations("hostConsole.roll");
  const tDice = useTranslations("diceSession.roll");
  const { room, locale } = useHostConsole();
  const requiredTag = helper.isSkill ? (helper.check?.requiredTag ?? null) : null;
  const rollers = sortRollers(room.players, room.game, requiredTag);
  const others = room.players.filter((player) => player.id !== helper.playerId);
  const roller = room.players.find((player) => player.id === helper.playerId)?.character;
  const weakness = roller
    ? pickLocalizedGameText(locale, roller.weaknessTraitRu, roller.weaknessTraitEn)
    : "";

  return (
    <div className="space-y-1">
      <label className="block space-y-1 text-sm">
        <span className="text-muted">{helper.isGroupRoll ? t("leader") : t("roller")}</span>
        <select
          id="console-roll-roller"
          className={selectClass}
          value={helper.playerId ?? ""}
          onChange={(event) => helper.setPlayerId(event.target.value)}
        >
          {rollers.map((player) => (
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

      {helper.isSkill ? (
        <>
          <label className={checkboxRowClass}>
            <input
              type="checkbox"
              className={checkboxClass}
              checked={helper.isGroupRoll}
              onChange={(event) => helper.setGroupRoll(event.target.checked)}
            />
            {t("groupRoll")}
          </label>
          {others.length > 0 ? (
            <fieldset className="space-y-0">
              <legend className="text-sm text-muted">{helper.preview?.plan ? tDice("helpers") : t("helpers")}</legend>
              {others.map((player) => {
                const relation = relationKindBetween(room, helper.playerId, player.id);
                const name = playerLabel(player, locale);
                return (
                  <label key={player.id} className={`${checkboxRowClass} ${relation === "CONFLICT" ? "text-muted" : ""}`}>
                    <input
                      type="checkbox"
                      className={checkboxClass}
                      disabled={relation === "CONFLICT"}
                      checked={helper.helperIds.includes(player.id)}
                      onChange={() => helper.toggleHelper(player.id)}
                    />
                    {relation === "CONFLICT"
                      ? tDice("conflictHelper", { player: name })
                      : relation === "BOND"
                        ? tDice("bondHelper", { player: name })
                        : name}
                  </label>
                );
              })}
            </fieldset>
          ) : null}
          <label className={checkboxRowClass}>
            <input
              type="checkbox"
              className={checkboxClass}
              checked={helper.weaknessActive}
              onChange={(event) => helper.setWeaknessActive(event.target.checked)}
            />
            {weakness ? t("weaknessNamed", { trait: weakness, value: roller?.weaknessValue ?? 0 }) : t("weakness")}
          </label>
        </>
      ) : (
        <p className="text-sm text-muted">{t("scaleHint")}</p>
      )}
    </div>
  );
}
