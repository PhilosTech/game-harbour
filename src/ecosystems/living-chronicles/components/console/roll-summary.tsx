"use client";

import { useTranslations } from "next-intl";
import type { CheckRoll } from "@/ecosystems/living-chronicles/game-state";
import { playerLabel } from "@/ecosystems/living-chronicles/lib/console/console-labels";
import { useHostConsole } from "./console-context";
import { useRollParts } from "./use-roll-parts";

const toneOf = (success: boolean | null) =>
  success === true
    ? "border-emerald-400/70 bg-emerald-950/70 text-emerald-100"
    : success === false
      ? "border-red-400/70 bg-red-950/70 text-red-100"
      : "border-accent/60 bg-background/40";

/** Passed or not, in one look: the verdict in large type and the numbers that decided it. */
export function RollHeadline({ check }: { check: CheckRoll }) {
  const t = useTranslations("hostConsole.roll");
  const { success, dc, total, sides, natural } = check;
  // The die alone decides here, so the comparison with the difficulty would mislead.
  const isDecidedByDie = dc !== null && sides === 20 && (natural === 1 || natural === 20);

  return (
    <div className={`flex flex-wrap items-baseline justify-between gap-x-3 rounded-xl border px-3 py-2 ${toneOf(success)}`}>
      <p className="text-xl font-bold">
        {success === null ? t("rolled") : success ? `✓ ${t("passed")}` : `✗ ${t("failed")}`}
      </p>
      <p className="text-base font-semibold tabular-nums">
        {dc === null
          ? total
          : isDecidedByDie
            ? t(natural === 20 ? "naturalBest" : "naturalWorst")
            : t("needed", { total, dc })}
      </p>
    </div>
  );
}

/** The whole result of a roll for the host: who, the verdict and what the total is made of. */
export function RollSummary({ check }: { check: CheckRoll }) {
  const t = useTranslations("hostConsole.roll");
  const { room, locale } = useHostConsole();
  const parts = useRollParts()(check);
  const player = room.players.find((item) => item.id === check.playerId);

  return (
    <div className="space-y-2">
      <p className="text-sm text-muted">{t("rolledBy", { player: playerLabel(player, locale) })}</p>
      <RollHeadline check={check} />
      <dl className="space-y-1 px-3 text-sm">
        {parts.map((part) => (
          <div key={part.id} className="flex items-baseline justify-between gap-3">
            <dt className="text-muted">{part.label}</dt>
            <dd className="font-semibold tabular-nums">{part.value}</dd>
          </div>
        ))}
        {parts.length > 1 ? (
          <div className="flex items-baseline justify-between gap-3 border-t border-border pt-1">
            <dt>{t("sum")}</dt>
            <dd className="text-base font-bold tabular-nums">{check.total}</dd>
          </div>
        ) : null}
      </dl>
    </div>
  );
}
