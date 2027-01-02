"use client";

import { ChevronMark } from "@/components/shared/chevron-mark";
import { useTranslations } from "next-intl";
import { resolveDiceConfig } from "@/ecosystems/living-chronicles/game-state";
import type { TaskRollState } from "@/ecosystems/living-chronicles/hooks/use-task-roll";
import { useHostConsole } from "./console-context";
import { buttonClass, summaryClass } from "./console-styles";
import { RollAddOns } from "./roll-add-ons";
import { RollParticipants } from "./roll-participants";
import { RollerSelect } from "./roller-select";

const pressedClass = `${buttonClass} border-accent bg-accent/15`;

/** What the host decides before the player acts; it can be changed until the player confirms a way. */
export function TaskConditions({ roll, offeredIds }: { roll: TaskRollState; offeredIds: string[] }) {
  const t = useTranslations("hostConsole.tasks");
  const { room, isBusy } = useHostConsole();
  const { setup, controls, update } = roll;
  const config = resolveDiceConfig(room.game.diceConfig ?? null, room.game.level);
  if (!setup) return null;

  return (
    <div className="space-y-2">
      {controls.hasBoundRoller ? null : <RollerSelect helper={controls} />}
      {controls.isSkill ? (
        <>
          {config?.help || config?.hindrance ? (
            <div className="flex flex-wrap gap-2">
              {config.help ? (
                <button
                  type="button"
                  aria-pressed={setup.help}
                  disabled={isBusy}
                  className={setup.help ? pressedClass : buttonClass}
                  onClick={() => update({ help: !setup.help })}
                >
                  {t("easier", { sides: 4 })}
                </button>
              ) : null}
              {config.hindrance ? (
                <button
                  type="button"
                  aria-pressed={setup.hindrance}
                  disabled={isBusy}
                  className={setup.hindrance ? pressedClass : buttonClass}
                  onClick={() => update({ hindrance: !setup.hindrance })}
                >
                  {t("harder")}
                </button>
              ) : null}
            </div>
          ) : null}
          <RollAddOns
            helper={controls}
            offeredIds={offeredIds}
            itemKey={setup.itemKey ?? null}
            onItemChange={(itemKey) => update({ itemKey: itemKey ?? undefined })}
          />
          <details>
            <summary className={summaryClass}>
              {t("conditions")}
              <ChevronMark />
            </summary>
            <RollParticipants helper={controls} />
          </details>
        </>
      ) : null}
    </div>
  );
}
