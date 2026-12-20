"use client";

import type { CheckVerdict } from "@/ecosystems/living-chronicles/game-state";
import { buildPredeterminedDiceNotation } from "@/lib/dice-notation";
import { useTranslations } from "next-intl";
import dynamic from "next/dynamic";
import { useCheckVerdict } from "./use-check-verdict";

const DiceRollSceneClient = dynamic(
  () =>
    import("@/components/shared/dice-roll-scene").then(
      (mod) => mod.DiceRollScene,
    ),
  { ssr: false },
);

type CheckVerdictLayerProps = {
  verdict: CheckVerdict | null;
  rollerName: string;
};

// Stage 1 checks roll a single die; stage 3 modifier dice will need mixed notation.
function toDiceNotation(dice: CheckVerdict["dice"]): string {
  return buildPredeterminedDiceNotation(
    dice.length,
    dice[0]?.sides ?? 20,
    dice.map((die) => die.value),
  );
}

/** 3D dice above everything, then a short verdict plaque: dice faces and success only. */
export function CheckVerdictLayer({
  verdict,
  rollerName,
}: CheckVerdictLayerProps) {
  const t = useTranslations("playerStage");
  const { phase, hasStartedDice, finishRoll } = useCheckVerdict(verdict);
  const isRolling = phase === "rolling" && verdict !== null;
  const diceLabel = verdict
    ? verdict.dice.map((die) => `d${die.sides}: ${die.value}`).join(" · ")
    : "";

  const verdictText =
    verdict?.success === true
      ? t("verdictSuccess", { name: rollerName })
      : verdict?.success === false
        ? t("verdictFailure", { name: rollerName })
        : t("verdictScale", { name: rollerName });

  return (
    <>
      {hasStartedDice ? (
        <div
          className={`fixed inset-0 z-[70] flex flex-col bg-black/85 backdrop-blur-sm ${
            isRolling ? "" : "invisible pointer-events-none"
          }`}
          role={isRolling ? "dialog" : undefined}
          aria-modal={isRolling ? true : undefined}
          aria-label={isRolling ? t("checkRollingBy", { name: rollerName }) : undefined}
        >
          <p className="shrink-0 px-4 pt-[max(1.5rem,env(safe-area-inset-top))] text-center text-sm text-white/80">
            {isRolling ? t("checkRollingBy", { name: rollerName }) : ""}
          </p>
          <div className="relative flex min-h-0 flex-1 items-center justify-center">
            <div className="h-full max-h-[600px] w-full max-w-[600px]">
              <DiceRollSceneClient
                rollId={verdict?.requestId ?? null}
                notation={verdict ? toDiceNotation(verdict.dice) : null}
                onComplete={finishRoll}
              />
            </div>
          </div>
        </div>
      ) : null}

      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 top-[max(5.5rem,calc(env(safe-area-inset-top)+4.5rem))] z-[65] flex justify-center"
      >
        {phase === "plaque" && verdict ? (
          <div
            className={`w-full max-w-sm rounded-2xl border-2 px-4 py-3 text-center shadow-2xl backdrop-blur-sm ${
              verdict.success === true
                ? "border-emerald-400 bg-emerald-950/90 text-emerald-50"
                : verdict.success === false
                  ? "border-red-400 bg-red-950/90 text-red-50"
                  : "border-accent bg-card/95 text-foreground"
            }`}
          >
            <p className="text-lg font-semibold">{verdictText}</p>
            <p className="mt-1 text-sm tabular-nums opacity-80">{diceLabel}</p>
          </div>
        ) : null}
      </div>
    </>
  );
}
