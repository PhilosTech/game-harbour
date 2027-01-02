"use client";

import { useTranslations } from "next-intl";
import { VerdictDice } from "@/ecosystems/living-chronicles/components/verdict-dice";
import type { useCheckVerdict } from "@/ecosystems/living-chronicles/hooks/use-check-verdict";
import { playerLabel } from "@/ecosystems/living-chronicles/lib/console/console-labels";
import { useHostConsole } from "./console-context";
import { buttonClass } from "./console-styles";
import { RollHeadline } from "./roll-summary";

/** The dice the players are watching, in a small window that leaves the console usable. */
export function RollWindow({ dice }: { dice: ReturnType<typeof useCheckVerdict> }) {
  const t = useTranslations("hostConsole.roll");
  const { room, scene, locale } = useHostConsole();
  const { verdict, phase, hasStartedDice, finishRoll, close } = dice;
  if (!hasStartedDice) return null;

  const isOpen = phase !== "idle" && verdict !== null;
  const player = room.players.find((item) => item.id === verdict?.playerId);
  const check = scene?.rolls.find((roll) => roll.check.requestId === verdict?.requestId)?.check;

  return (
    <section
      aria-label={t("window")}
      className={`fixed left-1/2 top-1/2 z-[65] flex w-[min(26rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 flex-col gap-3 rounded-2xl border border-accent/60 bg-card p-4 shadow-2xl ${
        isOpen ? "" : "pointer-events-none invisible"
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <p className="min-w-0 font-semibold">{t("rolledBy", { player: playerLabel(player, locale) })}</p>
        <button type="button" className={buttonClass} onClick={close}>
          {t("closeWindow")}
        </button>
      </div>
      <div className="h-[min(20rem,50vh)] overflow-hidden rounded-xl bg-black/60">
        <VerdictDice verdict={verdict} onComplete={finishRoll} />
      </div>
      <div role="status" className="min-h-12">
        {!isOpen ? null : phase === "plaque" && check ? (
          <RollHeadline check={check} />
        ) : (
          <p className="py-3 text-center text-sm text-muted">{t("rolling")}</p>
        )}
      </div>
    </section>
  );
}
