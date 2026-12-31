"use client";

import { useTranslations } from "next-intl";
import type { CheckRequest } from "@/ecosystems/living-chronicles/game-state";
import { playerLabel } from "@/ecosystems/living-chronicles/lib/console/console-labels";
import { useHostConsole } from "./console-context";
import { buttonClass } from "./console-styles";

/** The roll a player has been asked for, with its cancel button. */
export function PendingRoll({ request }: { request: CheckRequest }) {
  const t = useTranslations("hostConsole.roll");
  const { room, locale, run, isBusy } = useHostConsole();
  const player = room.players.find((item) => item.id === request.playerId);

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-accent/60 p-3 text-sm" role="status">
      <span className="min-w-0 flex-1">{t("waiting", { player: playerLabel(player, locale) })}</span>
      <button
        type="button"
        className={buttonClass}
        disabled={isBusy}
        onClick={() => void run({ type: "check_cancelled", requestId: request.requestId })}
      >
        {t("cancel")}
      </button>
    </div>
  );
}
