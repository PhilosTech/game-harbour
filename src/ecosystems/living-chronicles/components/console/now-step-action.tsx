"use client";

import { useTranslations } from "next-intl";
import type { NowStepId } from "@/ecosystems/living-chronicles/lib/console/console-steps";
import type { SessionSceneData } from "@/types/session-scene";
import { useHostConsole } from "./console-context";
import { buttonClass, primaryButtonClass } from "./console-styles";

type NowStepActionProps = {
  stepId: NowStepId;
  isNext: boolean;
  onStartScene: (scene: SessionSceneData) => void;
};

/** The one-tap action for a guide step, when the step has one. */
export function NowStepAction({ stepId, isNext, onStartScene }: NowStepActionProps) {
  const t = useTranslations("hostConsole.now");
  const { room, scene, run, isBusy } = useHostConsole();
  if (!scene) return null;
  const className = isNext ? primaryButtonClass : buttonClass;

  if (stepId === "read") {
    const visible = Boolean(room.activeScene?.textVisible);
    return (
      <button
        type="button"
        className={className}
        disabled={isBusy}
        onClick={() => void run({ type: "scene_text_visibility", visible: !visible })}
      >
        {visible ? t("hideText") : t("showText")}
      </button>
    );
  }

  const next = scene.nextScene;
  if (stepId !== "next" || !next) return null;
  return (
    <button type="button" className={className} disabled={isBusy} onClick={() => onStartScene(next)}>
      {t("startScene", { order: next.order })}
    </button>
  );
}
