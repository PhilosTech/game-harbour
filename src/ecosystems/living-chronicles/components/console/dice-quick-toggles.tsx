"use client";

import { useTranslations } from "next-intl";
import { resolveDiceConfig } from "@/ecosystems/living-chronicles/game-state";
import type { RollHelperState } from "@/ecosystems/living-chronicles/hooks/use-roll-helper";
import { useHostConsole } from "./console-context";
import { buttonClass } from "./console-styles";

const pressedClass = `${buttonClass} border-accent bg-accent/15`;

/** One tap to make the roll easier or harder; pressed = the die is in the roll. */
export function DiceQuickToggles({ helper }: { helper: RollHelperState }) {
  const t = useTranslations("hostConsole.tasks");
  const { room } = useHostConsole();
  const config = resolveDiceConfig(room.game.diceConfig ?? null, room.game.level);
  const plan = helper.preview?.plan;
  if (!config || !plan) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {config.help ? (
        <button
          type="button"
          aria-pressed={plan.bonus !== null}
          className={plan.bonus ? pressedClass : buttonClass}
          onClick={() => helper.setBonusOverride(plan.bonus ? null : 4)}
        >
          {t("easier", { sides: plan.bonus?.sides ?? 4 })}
        </button>
      ) : null}
      {config.hindrance ? (
        <button
          type="button"
          aria-pressed={plan.hindrance !== null}
          className={plan.hindrance ? pressedClass : buttonClass}
          onClick={() => helper.setHindranceOverride(plan.hindrance === null)}
        >
          {t("harder")}
        </button>
      ) : null}
    </div>
  );
}
