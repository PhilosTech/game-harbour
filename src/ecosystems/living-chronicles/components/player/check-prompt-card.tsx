"use client";

import { BusyDots } from "@/components/shared/busy-dots";
import { BusyLabel } from "@/components/shared/busy-label";
import type { PlayerCheckPrompt } from "@/ecosystems/living-chronicles/game-state";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import { useLocale, useTranslations } from "next-intl";
import { useId, useState } from "react";

/** Key by `prompt.requestId` so a new request resets the card. */
type CheckPromptCardProps = {
  prompt: PlayerCheckPrompt;
  onRoll: (requestId: string) => Promise<{ ok: boolean; error?: string }>;
  /** Present when the player chose a way of a task and may still choose another one. */
  onChangeWay?: () => Promise<{ ok: boolean }>;
};

// Players see only the trait and their dice: DC, bonuses and totals stay with the host.
export function CheckPromptCard({ prompt, onRoll, onChangeWay }: CheckPromptCardProps) {
  const t = useTranslations("playerStage");
  const tReasons = useTranslations("diceSession.player.reasons");
  const locale = useLocale();
  const titleId = useId();
  const [isRolling, setIsRolling] = useState(false);
  const [isChanging, setIsChanging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const approach = prompt.approach && pickLocalizedGameText(locale, prompt.approach.labelRu, prompt.approach.labelEn);

  const handleRoll = async () => {
    setError(null);
    setIsRolling(true);
    const ack = await onRoll(prompt.requestId);
    if (!ack.ok) {
      setIsRolling(false);
      setError(t("checkRollFailed"));
    }
  };

  const handleChange = async () => {
    if (!onChangeWay) return;
    setError(null);
    setIsChanging(true);
    const ack = await onChangeWay();
    if (!ack.ok) {
      setIsChanging(false);
      setError(t("changeWayFailed"));
    }
  };

  return (
    <section
      aria-labelledby={titleId}
      className="relative z-30 mx-4 mb-3 shrink-0 rounded-2xl border-2 border-accent bg-card/95 p-4 shadow-2xl backdrop-blur-sm"
    >
      {approach ? <p className="mb-1 text-sm font-medium text-accent">{approach}</p> : null}
      <h2 id={titleId} className="text-lg font-semibold leading-snug">
        {prompt.traitLabel
          ? t("checkTitle", { trait: prompt.traitLabel })
          : t("checkTitleNoTrait")}
      </h2>
      <p className="mt-1 text-sm text-muted">
        {t("checkDice", { dice: prompt.dice.join(", ") })}
      </p>
      {prompt.modifiers ? (
        <ul className="mt-1 text-sm">
          {prompt.modifiers.map((die) => (
            <li key={die.role} className={die.role === "bonus" ? "text-emerald-300" : "text-amber-300"}>
              {die.role === "bonus" ? "+" : "-"}d{die.sides}: {die.reasons.map((reason) => tReasons(reason)).join(", ")}
            </li>
          ))}
        </ul>
      ) : null}

      <button
        type="button"
        onClick={() => void handleRoll()}
        disabled={isRolling || isChanging}
        aria-busy={isRolling}
        className="mt-4 min-h-14 w-full rounded-xl bg-accent text-lg font-bold text-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-60"
      >
        {isRolling ? <span className="inline-flex items-center gap-2">{t("checkRolling")}<BusyDots /></span> : t("checkRoll")}
      </button>

      {onChangeWay ? (
        <button
          type="button"
          onClick={() => void handleChange()}
          disabled={isRolling || isChanging}
          className="mt-2 min-h-12 w-full rounded-xl border border-border bg-white/5 focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-60"
        >
          <BusyLabel isBusy={isChanging}>{t("changeWay")}</BusyLabel>
        </button>
      ) : null}

      {error ? (
        <p role="alert" className="mt-2 text-center text-sm text-red-300">
          {error}
        </p>
      ) : null}
    </section>
  );
}
