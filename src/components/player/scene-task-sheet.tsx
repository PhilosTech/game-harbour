"use client";

import {
  type PlayerStageTask,
  useTaskSheet,
} from "@/components/player/use-task-sheet";
import { useTranslations } from "next-intl";
import { useId } from "react";

type SceneTaskSheetProps = {
  tasks: PlayerStageTask[];
  ownHeroSlotId?: string;
};

export function SceneTaskSheet({ tasks, ownHeroSlotId }: SceneTaskSheetProps) {
  const t = useTranslations("playerStage");
  const listId = useId();
  const { sortedTasks, isExpanded, toggle } = useTaskSheet(
    tasks,
    ownHeroSlotId,
  );

  return (
    <section
      aria-label={t("tasksTitle")}
      className="relative z-20 mx-4 mb-6 shrink-0 overflow-hidden rounded-2xl border border-accent/40 bg-card/95 shadow-2xl backdrop-blur-sm"
    >
      <button
        type="button"
        onClick={toggle}
        aria-expanded={isExpanded}
        aria-controls={listId}
        className="flex min-h-11 w-full items-center justify-between gap-3 px-4 py-2 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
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
        className="max-h-[min(24vh,240px)] space-y-2 overflow-y-auto overscroll-contain px-3 pb-3"
      >
        {sortedTasks.map((task) => (
          <li
            key={task.id}
            className={`rounded-xl border px-3 py-2.5 ${
              task.isOwn
                ? "border-accent bg-accent/15"
                : "border-border bg-white/5"
            }`}
          >
            {task.isOwn ? (
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-accent">
                {t("yourTask")}
              </p>
            ) : null}
            <p className="whitespace-pre-wrap text-base leading-relaxed">
              {task.text}
            </p>
            {task.options?.length ? (
              <div className="mt-2 text-sm">
                <p className="text-muted">{t("taskOptions")}</p>
                <ul className="list-disc space-y-0.5 pl-5">
                  {task.options.map((option, index) => (
                    <li key={index}>{option}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </li>
        ))}
      </ol>
    </section>
  );
}
