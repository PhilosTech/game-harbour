"use client";

import { useTranslations } from "next-intl";
import type { RollHelperState } from "@/ecosystems/living-chronicles/hooks/use-roll-helper";
import { heroSlotLabel } from "@/ecosystems/living-chronicles/lib/console/console-labels";
import { useHostConsole } from "./console-context";
import { buttonClass } from "./console-styles";

/** A role check whose hero nobody took: hand it to another hero (the roller list) or skip its group. */
export function RollRoleNotice({ helper }: { helper: RollHelperState }) {
  const t = useTranslations("hostConsole.roll");
  const { room, locale, skippedGroups, toggleSkippedGroup } = useHostConsole();
  const check = helper.check;
  if (!check || !helper.isUnclaimedRole) return null;

  const isSkipped = skippedGroups.has(check.group);
  const role = heroSlotLabel(check.heroSlotId, room.lobby, locale) ?? check.heroSlotId ?? "";

  return (
    <div className="space-y-2 rounded-xl border border-amber-500/50 p-3 text-sm" role="note">
      <p>{isSkipped ? t("skipped") : t("unclaimedRole", { role })}</p>
      <div className="flex flex-wrap gap-2">
        {isSkipped ? (
          <button type="button" className={buttonClass} onClick={() => toggleSkippedGroup(check.group)}>
            {t("unskip")}
          </button>
        ) : (
          <>
            <button
              type="button"
              className={buttonClass}
              onClick={() => document.getElementById("console-roll-roller")?.focus()}
            >
              {t("handOver")}
            </button>
            <button type="button" className={buttonClass} onClick={() => toggleSkippedGroup(check.group)}>
              {t("skip")}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
