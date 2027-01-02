"use client";

import { useTranslations } from "next-intl";
import type { CheckRequest } from "@/ecosystems/living-chronicles/game-state";
import { playerLabel } from "@/ecosystems/living-chronicles/lib/console/console-labels";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import type { HostAction } from "@/session-engine/room-host-action-schema";
import { useHostConsole } from "./console-context";
import { buttonClass } from "./console-styles";

type PendingRollProps = {
  request: CheckRequest;
  /** The same roll made here, for a player whose phone does not work. */
  rollForPlayer?: HostAction | null;
};

/** The roll a player is about to make: the way they chose and how to call it off. */
export function PendingRoll({ request, rollForPlayer }: PendingRollProps) {
  const t = useTranslations("hostConsole.roll");
  const { room, locale, run, isBusy } = useHostConsole();
  const approach = request.approach && pickLocalizedGameText(locale, request.approach.labelRu, request.approach.labelEn);
  const player = room.players.find((item) => item.id === request.playerId);

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-accent/60 p-3 text-sm" role="status">
      <span className="min-w-0 flex-1 basis-full">
        {approach ? (
          <span className="block text-base font-semibold">
            {t("chose", { player: playerLabel(player, locale), way: approach })}
          </span>
        ) : null}
        {t("waiting", { player: playerLabel(player, locale) })}
      </span>
      {rollForPlayer ? (
        <button type="button" className={buttonClass} disabled={isBusy} onClick={() => void run(rollForPlayer)}>
          {t("rollForPlayer")}
        </button>
      ) : null}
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
