"use client";

import {
  type PlayerStageTask,
  type SortedStageTask,
  useTaskSheet,
} from "@/components/player/use-task-sheet";
import { HelpOffer, type OfferHelp } from "@/components/player/help-offer";
import { TaskOptions, type ChooseWay, type TaskOptionsMode } from "@/components/player/task-options";
import { useTranslations } from "next-intl";
import { useId } from "react";

type SceneTaskSheetProps = {
  tasks: PlayerStageTask[];
  ownHeroSlotId?: string;
  claimedHeroSlotIds?: string[];
  /** Undefined while this player is asked to roll: the ways are only listed. */
  onChooseWay?: ChooseWay;
  isWaitingForRoll?: boolean;
  playerId?: string;
  canVote?: boolean;
  onOfferHelp?: OfferHelp;
  helplessHeroSlotIds?: string[];
};

export function SceneTaskSheet({
  tasks,
  ownHeroSlotId,
  claimedHeroSlotIds = [],
  onChooseWay,
  isWaitingForRoll,
  playerId,
  canVote = false,
  onOfferHelp,
  helplessHeroSlotIds = [],
}: SceneTaskSheetProps) {
  const t = useTranslations("playerStage");
  const listId = useId();
  const { sortedTasks, isExpanded, toggle } = useTaskSheet(
    tasks,
    ownHeroSlotId,
    playerId,
  );
  const modeOf = (task: SortedStageTask): TaskOptionsMode => {
    const isUnclaimedRole = !task.rollerId && task.heroSlotId && !claimedHeroSlotIds.includes(task.heroSlotId);
    if (task.isOwn || isUnclaimedRole) return "choose";
    return canVote && !task.heroSlotId ? "vote" : "list";
  };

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
        className="max-h-[min(42vh,24rem)] space-y-2 overflow-y-auto overscroll-contain px-3 pb-3"
      >
        {sortedTasks.map((task) => (
          <li
            key={task.id}
            className={`rounded-xl border px-3 py-2.5 ${
              task.isDone
                ? "border-border bg-white/5 opacity-60"
                : task.isOwn
                  ? "border-accent bg-accent/15"
                  : "border-border bg-white/5"
            }`}
          >
            {task.isDone ? (
              <p className="mb-1 text-xs font-semibold text-emerald-300">
                ✓ {t("taskDone")}
              </p>
            ) : null}
            {task.isOwn ? (
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-accent">
                {t("yourTask")}
              </p>
            ) : null}
            <p className="whitespace-pre-wrap text-base leading-relaxed">
              {task.text}
            </p>
            {task.isDone ? null : (
              <TaskOptions
                task={task}
                mode={modeOf(task)}
                isWaitingForRoll={isWaitingForRoll}
                onChoose={onChooseWay}
              />
            )}
            {onOfferHelp &&
            playerId &&
            !task.isDone &&
            !task.isOwn &&
            task.heroSlotId &&
            !helplessHeroSlotIds.includes(task.heroSlotId) ? (
              <HelpOffer
                taskId={task.id}
                isOffered={task.helpers?.includes(playerId) ?? false}
                onOffer={onOfferHelp}
              />
            ) : null}
          </li>
        ))}
      </ol>
    </section>
  );
}
