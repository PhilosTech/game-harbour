"use client";

import type { CheckVerdict } from "@/ecosystems/living-chronicles/game-state";
import { buildMixedDiceNotation } from "@/lib/dice-notation";
import dynamic from "next/dynamic";

const DiceRollSceneClient = dynamic(
  () => import("@/components/shared/dice-roll-scene").then((mod) => mod.DiceRollScene),
  { ssr: false },
);

/** Modifier dice are thrown first and the main die after them. */
function toDiceThrows(dice: CheckVerdict["dice"]) {
  const modifiers = dice.filter((die) => die.role);
  const main = buildMixedDiceNotation(dice.filter((die) => !die.role));
  return modifiers.length > 0
    ? { notation: buildMixedDiceNotation(modifiers), followUpNotation: main }
    : { notation: main, followUpNotation: null };
}

type VerdictDiceProps = {
  verdict: CheckVerdict | null;
  onComplete: (requestId: string) => void;
};

/** The 3D throw of a check. Keep it mounted between rolls: setting the scene up is slow. */
export function VerdictDice({ verdict, onComplete }: VerdictDiceProps) {
  return (
    <DiceRollSceneClient
      rollId={verdict?.requestId ?? null}
      {...(verdict ? toDiceThrows(verdict.dice) : { notation: null })}
      onComplete={onComplete}
    />
  );
}
