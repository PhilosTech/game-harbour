"use client";

import { useTranslations } from "next-intl";
import { buildConsoleTasks } from "@/ecosystems/living-chronicles/lib/console/console-tasks";
import { useHostConsole } from "./console-context";
import { ConsolePanel } from "./console-panel";
import { TaskCard } from "./task-card";

/** The scene's tasks: who does what, how, and what follows. */
export function TaskCards() {
  const t = useTranslations("hostConsole.tasks");
  const { scene } = useHostConsole();
  if (!scene) return null;
  const items = buildConsoleTasks(scene);

  return (
    <ConsolePanel id="console-tasks" title={t("title")}>
      {items.length === 0 ? <p className="text-sm text-muted">{t("empty")}</p> : null}
      <ul className="space-y-3">
        {items.map((item) => (
          <TaskCard key={`${scene.scene.sceneKey}:${item.id}`} item={item} />
        ))}
      </ul>
    </ConsolePanel>
  );
}
