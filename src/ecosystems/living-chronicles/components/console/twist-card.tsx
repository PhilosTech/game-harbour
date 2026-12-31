"use client";

import { useTranslations } from "next-intl";
import { buildNarrationAction } from "@/ecosystems/living-chronicles/lib/console/console-actions";
import { formatEffect, traitLabelFor } from "@/ecosystems/living-chronicles/lib/console/console-labels";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import { findAppliedTwist, findTwist, TWIST_DC_SHIFT, twistNarrationId } from "@/session-engine/room-add-ons";
import { useFlagLabels, useHostConsole } from "./console-context";
import { buttonClass, primaryButtonClass } from "./console-styles";

/** The mid-game event of the scene: what it says, what it changes and its one button. */
export function TwistCard({ sceneKey }: { sceneKey: string }) {
  const t = useTranslations("addOns.console");
  const { room, locale, run, isBusy } = useHostConsole();
  const flags = useFlagLabels();
  const twist = findTwist(room.game, sceneKey);
  if (!twist) return null;

  const applied = findAppliedTwist(room);
  const isShown = room.narrations.some((item) => item.narrationId === twistNarrationId(sceneKey) && item.visible);
  const trait = (key: string) => traitLabelFor(key, room.game, room.lobby, locale) ?? key;
  const changes = [
    ...twist.effects.map((effect) => formatEffect(effect, room.game, locale, flags)),
    ...(twist.harderTrait ? [t("twistHarder", { trait: trait(twist.harderTrait), value: TWIST_DC_SHIFT })] : []),
    ...(twist.easierTrait ? [t("twistEasier", { trait: trait(twist.easierTrait), value: TWIST_DC_SHIFT })] : []),
  ];
  const toggleText = buildNarrationAction("transition", twistNarrationId(sceneKey), twist.textRu, twist.textEn, !isShown);

  return (
    <section className="space-y-2 rounded-xl border border-accent/60 p-3 text-sm">
      <h3 className="font-semibold">{t("twistTitle")}</h3>
      <p className="whitespace-pre-wrap text-base leading-relaxed">
        {pickLocalizedGameText(locale, twist.textRu, twist.textEn)}
      </p>
      {changes.length > 0 ? <p className="text-muted">{t("twistChanges", { changes: changes.join(", ") })}</p> : null}
      <div className="flex flex-wrap gap-2">
        {applied ? (
          <>
            <button type="button" className={buttonClass} disabled={isBusy} onClick={() => void run(toggleText)}>
              {isShown ? t("twistHide") : t("twistShow")}
            </button>
            <button
              type="button"
              className={buttonClass}
              disabled={isBusy}
              onClick={() =>
                void run({ type: "event_undone", eventId: applied.eventId }, ...(isShown ? [toggleText] : []))
              }
            >
              {t("twistUndo")}
            </button>
          </>
        ) : (
          <button
            type="button"
            className={primaryButtonClass}
            disabled={isBusy}
            onClick={() => void run({ type: "twist_applied", sceneKey })}
          >
            {t("twistStart")}
          </button>
        )}
      </div>
    </section>
  );
}
