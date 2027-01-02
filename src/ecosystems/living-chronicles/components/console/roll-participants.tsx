"use client";

import { useTranslations } from "next-intl";
import type { RollControls } from "@/ecosystems/living-chronicles/hooks/use-roll-helper";
import { relationKindBetween } from "@/ecosystems/living-chronicles/lib/console/console-dice";
import { playerLabel } from "@/ecosystems/living-chronicles/lib/console/console-labels";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import { useHostConsole } from "./console-context";
import { RollerSelect } from "./roller-select";

const checkboxRowClass = "flex min-h-11 cursor-pointer items-center gap-3 text-sm";
const checkboxClass = "h-5 w-5 shrink-0 accent-[var(--accent)]";

/** Helpers, the weakness switch and, for a task with its own hero, another roller. */
export function RollParticipants({ helper }: { helper: RollControls }) {
  const t = useTranslations("hostConsole.roll");
  const tDice = useTranslations("diceSession.roll");
  const { room, locale } = useHostConsole();
  const others = room.players.filter((player) => player.id !== helper.playerId);
  const roller = room.players.find((player) => player.id === helper.playerId)?.character;
  const weakness = roller
    ? pickLocalizedGameText(locale, roller.weaknessTraitRu, roller.weaknessTraitEn)
    : "";

  return (
    <div className="space-y-1">
      {helper.hasBoundRoller ? <RollerSelect helper={helper} /> : null}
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
          {others.length > 0 && !helper.isGroupRoll ? (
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
