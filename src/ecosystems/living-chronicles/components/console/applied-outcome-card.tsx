"use client";

import { useTranslations } from "next-intl";
import {
  buildTransitionAction,
  hasTransitionText,
  transitionNarrationId,
} from "@/ecosystems/living-chronicles/lib/console/console-actions";
import { formatEffect } from "@/ecosystems/living-chronicles/lib/console/console-labels";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import type { RoomOutcomeDefinition } from "@/session-engine/room-game";
import { useFlagLabels, useHostConsole } from "./console-context";
import { buttonClass, limitBadgeClass, primaryButtonClass } from "./console-styles";

type AppliedOutcomeCardProps = {
  outcome: RoomOutcomeDefinition;
  /** The outcome_applied event, the target of undo. */
  eventId: string;
};

/** The transition text large enough to read aloud, its show button and undo. */
export function AppliedOutcomeCard({ outcome, eventId }: AppliedOutcomeCardProps) {
  const t = useTranslations("hostConsole.outcomes");
  const { room, scene, locale, run, isBusy } = useHostConsole();
  const flags = useFlagLabels();
  if (!scene) return null;

  const sceneKey = scene.scene.sceneKey;
  const isKeptForFinale = scene.game?.hasPersonalEndings ?? false;
  const entry = room.journal.find((item) => item.eventId === eventId);
  const atLimit = entry?.kind === "outcome_applied" ? entry.atLimit : [];
  const effects = entry?.kind === "outcome_applied" ? entry.effects : outcome.effects;
  const narrationId = transitionNarrationId(sceneKey, outcome);
  const isShown = room.narrations.some((item) => item.narrationId === narrationId && item.visible);
  const transition = pickLocalizedGameText(locale, outcome.textRu ?? "", outcome.textEn ?? "");

  // The transition of an undone outcome no longer applies, so it leaves the players' screens too.
  const undo = () =>
    void run({ type: "event_undone", eventId }, ...(isShown ? [buildTransitionAction(sceneKey, outcome, false)] : []));

  return (
    <div className="space-y-2 rounded-xl border border-emerald-500/50 bg-background/40 p-3">
      <p className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-emerald-300">{t("applied")}:</span>
        <span className="font-semibold">{pickLocalizedGameText(locale, outcome.labelRu, outcome.labelEn)}</span>
        {atLimit.length > 0 ? <span className={limitBadgeClass}>{t("atLimit")}</span> : null}
      </p>
      {effects.length > 0 ? (
        <p className="text-xs text-muted">{effects.map((effect) => formatEffect(effect, room.game, locale, flags)).join(", ")}</p>
      ) : null}
      {transition ? (
        <>
          <p className="text-xs uppercase tracking-wide text-muted">{isKeptForFinale ? t("keptForFinale") : t("readAloud")}</p>
          <p className="whitespace-pre-wrap text-lg leading-relaxed">{transition}</p>
        </>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {hasTransitionText(outcome) && !isKeptForFinale ? (
          <button
            type="button"
            className={isShown ? buttonClass : primaryButtonClass}
            disabled={isBusy}
            onClick={() => void run(buildTransitionAction(sceneKey, outcome, !isShown))}
          >
            {isShown ? t("hideTransition") : t("showTransition")}
          </button>
        ) : null}
        <button type="button" className={buttonClass} disabled={isBusy} onClick={undo}>
          {t("undo")}
        </button>
      </div>
    </div>
  );
}
