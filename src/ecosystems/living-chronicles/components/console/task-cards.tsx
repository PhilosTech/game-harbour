"use client";

import { useTranslations } from "next-intl";
import { assignStandIns, buildConsoleTasks } from "@/ecosystems/living-chronicles/lib/console/console-tasks";
import { useHostConsole } from "./console-context";
import { ConsolePanel } from "./console-panel";
import { TaskCard } from "./task-card";

/** The scene's tasks: who does what, how, and what follows. */
export function TaskCards() {
  const t = useTranslations("hostConsole.tasks");
  const { scene, room, skippedGroups } = useHostConsole();
  if (!scene) return null;
  const items = buildConsoleTasks(scene);
  const standIns = assignStandIns(items, room, skippedGroups);

  return (
    <ConsolePanel id="console-tasks" title={t("title")}>
      {items.length === 0 ? <p className="text-sm text-muted">{t("empty")}</p> : null}
      <ul className="space-y-3">
        {items.map((item) => (
          <TaskCard key={`${scene.scene.sceneKey}:${item.id}`} item={item} standInId={standIns.get(item.id) ?? null} />
        ))}
      </ul>
    </ConsolePanel>
  );
}
