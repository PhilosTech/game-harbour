"use client";

import { useTranslations } from "next-intl";
import { assignStandIns, buildConsoleTasks } from "@/ecosystems/living-chronicles/lib/console/console-tasks";
import { useHostConsole } from "./console-context";
import { checkboxClass, checkboxRowClass } from "./console-styles";
import { ConsolePanel } from "./console-panel";
import { TaskCard } from "./task-card";
import { useOpenTasks } from "./use-open-tasks";

/** The scene's tasks: who does what, how, and what follows. */
export function TaskCards() {
  const t = useTranslations("hostConsole.tasks");
  const { scene, room, run, isBusy, skippedGroups } = useHostConsole();
  const items = scene ? buildConsoleTasks(scene) : [];
  const openTasks = useOpenTasks(items);
  if (!scene) return null;
  const standIns = assignStandIns(items, room, skippedGroups);

  return (
    <ConsolePanel id="console-tasks" title={t("title")}>
      {items.length === 0 ? <p className="text-sm text-muted">{t("empty")}</p> : null}
      <ul className="space-y-3">
        {items.map((item) => (
          <TaskCard
            key={`${scene.scene.sceneKey}:${item.id}`}
            item={item}
            standInId={standIns.get(item.id) ?? null}
            isOpen={openTasks.isOpen(item)}
            onToggle={() => openTasks.toggle(item)}
          />
        ))}
      </ul>
      {items.length > 0 ? (
        <label className={checkboxRowClass}>
          <input
            type="checkbox"
            className={checkboxClass}
            checked={room.autoShowTransition}
            disabled={isBusy}
            onChange={(event) =>
              void run({ type: "host_preferences_updated", autoShowTransition: event.target.checked })
            }
          />
          {t("autoShow")}
        </label>
      ) : null}
    </ConsolePanel>
  );
}
