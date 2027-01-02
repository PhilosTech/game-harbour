"use client";

import { useTranslations } from "next-intl";
import { buildHideAllButBackground } from "@/ecosystems/living-chronicles/lib/console/console-actions";
import { isTaskClosed } from "@/session-engine/room-tasks";
import { useHostConsole } from "./console-context";
import { buttonClass } from "./console-styles";

/** Always tells the host what is on the players' screens right now. */
export function PlayersSeeLine() {
  const t = useTranslations("hostConsole.playersSee");
  const { room, scene, run, isBusy } = useHostConsole();
  const active = room.activeScene;
  const tasks = scene?.scene.tasks ?? [];
  const pictures = scene?.scene.illustrations ?? [];

  const items: string[] = [];
  if (active?.imageUrl) items.push(t("background"));
  if (active?.textVisible) items.push(t("text"));
  for (const task of active?.visibleTasks ?? []) {
    if (active && isTaskClosed(room, active.sceneKey, task.id)) continue;
    items.push(t("task", { number: tasks.findIndex((item) => item.id === task.id) + 1 }));
  }
  for (const picture of active?.visibleIllustrations ?? []) {
    items.push(t("picture", { number: pictures.findIndex((item) => item.id === picture.id) + 1 }));
  }
  for (const narration of room.narrations.filter((item) => item.visible)) {
    items.push(t(narration.kind));
  }

  const hideActions = buildHideAllButBackground(room);

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl bg-background/40 px-3 py-2 text-sm" aria-live="polite">
      <p className="min-w-48 flex-1">
        <span className="text-muted">{t("label")} </span>
        {items.length > 0 ? items.join(", ") : t("nothing")}
      </p>
      <button
        type="button"
        className={buttonClass}
        disabled={isBusy || hideActions.length === 0}
        onClick={() => void run(...hideActions)}
      >
        {t("hideAll")}
      </button>
    </div>
  );
}
