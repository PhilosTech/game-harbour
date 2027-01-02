"use client";

import { type PlayerStageTask, useTaskSheet } from "@/components/player/use-task-sheet";
import { SceneTaskCard, type TaskCardContext } from "@/components/player/scene-task-card";
import { useTranslations } from "next-intl";
import { useId } from "react";

type SceneTaskSheetProps = {
  tasks: PlayerStageTask[];
  context: TaskCardContext;
};

export function SceneTaskSheet({ tasks, context }: SceneTaskSheetProps) {
  const t = useTranslations("playerStage");
  const listId = useId();
  const { sortedTasks, isExpanded, toggle } = useTaskSheet(tasks, context.ownHeroSlotId, context.playerId);

  return (
    <section
      aria-label={t("tasksTitle")}
      className="relative z-20 mx-4 mb-6 flex min-h-11 flex-col overflow-hidden rounded-2xl border border-accent/40 bg-card/95 shadow-2xl backdrop-blur-sm"
    >
      <button
        type="button"
        onClick={toggle}
        aria-expanded={isExpanded}
        aria-controls={listId}
        className="flex min-h-11 w-full shrink-0 items-center justify-between gap-3 px-4 py-2 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
      >
        <span className="text-sm font-semibold uppercase tracking-wide text-accent">
          {t("tasksCount", { count: tasks.length })}
        </span>
        <span className="flex items-center gap-1.5 text-xs text-muted">
          {isExpanded ? t("collapseTasks") : t("expandTasks")}
          <span
            aria-hidden
            className={`inline-block transition-transform ${isExpanded ? "rotate-180" : ""}`}
          >
            ⌃
          </span>
        </span>
      </button>

      <ol
        id={listId}
        hidden={!isExpanded}
        className="max-h-[min(42vh,24rem)] min-h-0 space-y-2 overflow-y-auto overscroll-contain px-3 pb-3"
      >
        {sortedTasks.map((task) => (
          <SceneTaskCard key={task.id} task={task} context={context} />
        ))}
      </ol>
    </section>
  );
}
