"use client";

import { useTranslations } from "next-intl";
import { buildApplyOutcomeActions } from "@/ecosystems/living-chronicles/lib/console/console-actions";
import { findSuggestedOutcome, type NowStepId } from "@/ecosystems/living-chronicles/lib/console/console-scene";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import type { SessionSceneData } from "@/types/session-scene";
import { useHostConsole } from "./console-context";
import { buttonClass, primaryButtonClass } from "./console-styles";

type NowStepActionProps = {
  stepId: NowStepId;
  onStartScene: (scene: SessionSceneData) => void;
};

/** The one-tap action for a guide step, when the step has one. */
export function NowStepAction({ stepId, onStartScene }: NowStepActionProps) {
  const t = useTranslations("hostConsole.now");
  const { room, scene, locale, run, isBusy } = useHostConsole();
  if (!scene) return null;

  if (stepId === "read") {
    const visible = Boolean(room.activeScene?.textVisible);
    return (
      <button
        type="button"
        className={buttonClass}
        disabled={isBusy}
        onClick={() => void run({ type: "scene_text_visibility", visible: !visible })}
      >
        {visible ? t("hideText") : t("showText")}
      </button>
    );
  }

  if (stepId === "outcome") {
    const suggested = findSuggestedOutcome(scene);
    if (!suggested) return null;
    const label = pickLocalizedGameText(locale, suggested.outcome.labelRu, suggested.outcome.labelEn);
    return (
      <button
        type="button"
        className={`${primaryButtonClass} w-full sm:w-auto`}
        disabled={isBusy}
        onClick={() =>
          void run(
            ...buildApplyOutcomeActions(
              scene.scene.sceneKey,
              suggested.outcome,
              suggested.checkEventId,
              room.autoShowTransition,
            ),
          )
        }
      >
        {t("applySuggested", { label })}
      </button>
    );
  }

  if (stepId === "next") {
    if (!scene.nextScene) return <span className="text-xs text-muted">{t("lastScene")}</span>;
    const next = scene.nextScene;
    return (
      <button type="button" className={buttonClass} disabled={isBusy} onClick={() => onStartScene(next)}>
        {t("startScene", { order: next.order })}
      </button>
    );
  }

  return null;
}
