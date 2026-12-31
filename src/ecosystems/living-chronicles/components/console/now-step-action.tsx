"use client";

import { useTranslations } from "next-intl";
import { buildTaskVisibilityAction } from "@/ecosystems/living-chronicles/lib/console/console-actions";
import type { NowStepId } from "@/ecosystems/living-chronicles/lib/console/console-steps";
import { buildConsoleTasks } from "@/ecosystems/living-chronicles/lib/console/console-tasks";
import type { SessionSceneData } from "@/types/session-scene";
import { useHostConsole } from "./console-context";
import { buttonClass } from "./console-styles";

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

  if (stepId === "tasks") {
    const shown = new Set(room.activeScene?.visibleTasks.map((task) => task.id));
    const actions = buildConsoleTasks(scene).flatMap((item) =>
      item.task && !shown.has(item.task.id) ? (buildTaskVisibilityAction(item, true, locale) ?? []) : [],
    );
    if (actions.length === 0) return null;
    return (
      <button type="button" className={buttonClass} disabled={isBusy} onClick={() => void run(...actions)}>
        {t("showTasks")}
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
