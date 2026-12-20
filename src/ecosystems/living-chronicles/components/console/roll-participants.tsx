"use client";

import { useTranslations } from "next-intl";
import type { RollHelperState } from "@/ecosystems/living-chronicles/hooks/use-roll-helper";
import { playerLabel } from "@/ecosystems/living-chronicles/lib/console/console-labels";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import { useHostConsole } from "./console-context";
import { selectClass } from "./console-styles";

const checkboxRowClass = "flex min-h-11 cursor-pointer items-center gap-3 text-sm";
const checkboxClass = "h-5 w-5 shrink-0 accent-[var(--accent)]";

/** Roller (or group leader), helpers and the weakness switch. */
export function RollParticipants({ helper }: { helper: RollHelperState }) {
  const t = useTranslations("hostConsole.roll");
  const { room, locale } = useHostConsole();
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
          {room.players.map((player) => (
            <option key={player.id} value={player.id}>
              {playerLabel(player, locale)}
            </option>
          ))}
        </select>
      </label>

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
              <legend className="text-sm text-muted">{t("helpers")}</legend>
              {others.map((player) => (
                <label key={player.id} className={checkboxRowClass}>
                  <input
                    type="checkbox"
                    className={checkboxClass}
                    checked={helper.helperIds.includes(player.id)}
                    onChange={() => helper.toggleHelper(player.id)}
                  />
                  {playerLabel(player, locale)}
                </label>
              ))}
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
