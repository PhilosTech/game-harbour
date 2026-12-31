"use client";

import { useTranslations } from "next-intl";
import { resolveDiceConfig } from "@/ecosystems/living-chronicles/game-state";
import type { RollHelperState } from "@/ecosystems/living-chronicles/hooks/use-roll-helper";
import { useHostConsole } from "./console-context";
import { selectClass } from "./console-styles";

const AUTO = "auto";
const NONE = "none";

/** The host's manual change of the bonus and hindrance dice; only dice the game allows. */
export function DicePlanControls({ helper }: { helper: RollHelperState }) {
  const t = useTranslations("diceSession.roll");
  const { room } = useHostConsole();
  const config = resolveDiceConfig(room.game.diceConfig ?? null, room.game.level);
  const plan = helper.preview?.plan;
  if (!config || !plan) return null;

  const sides = [...(config.help ? [4 as const] : []), ...(config.strongBonus ? [8 as const] : [])];
  const bonus = helper.override.bonus;

  return (
    <div className="space-y-1">
      {sides.length > 0 ? (
        <label className="block space-y-1 text-sm">
          <span className="text-muted">{t("bonusDie")}</span>
          <select
            className={selectClass}
            value={bonus === undefined ? AUTO : (bonus ?? NONE)}
            onChange={(event) => {
              const { value } = event.target;
              helper.setBonusOverride(value === AUTO ? undefined : (sides.find((item) => String(item) === value) ?? null));
            }}
          >
            <option value={AUTO}>{t("bonusAuto")}</option>
            <option value={NONE}>{t("bonusNone")}</option>
            {sides.map((value) => (
              <option key={value} value={value}>
                d{value}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      {config.hindrance ? (
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
          <input
            type="checkbox"
            className="h-5 w-5 shrink-0 accent-[var(--accent)]"
            checked={plan.hindrance !== null}
            onChange={(event) => helper.setHindranceOverride(event.target.checked)}
          />
          {t("hindranceDie")}
        </label>
      ) : null}
    </div>
  );
}
