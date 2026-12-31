"use client";

import { useTranslations } from "next-intl";
import { buildTaskVisibilityAction } from "@/ecosystems/living-chronicles/lib/console/console-actions";
import { heroSlotLabel } from "@/ecosystems/living-chronicles/lib/console/console-labels";
import { isTaskDone, taskGroupKeys, type ConsoleTask } from "@/ecosystems/living-chronicles/lib/console/console-tasks";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import { AppliedOutcomeCard } from "./applied-outcome-card";
import { useHostConsole } from "./console-context";
import { badgeClass, buttonClass } from "./console-styles";
import { useRollBreakdown } from "./roll-result";
import { TaskOutcomes } from "./task-outcomes";
import { TaskRoll } from "./task-roll";

/** One task from the action to its consequence. */
export function TaskCard({ item, standInId }: { item: ConsoleTask; standInId: string | null }) {
  const t = useTranslations("hostConsole.tasks");
  const { room, locale, run, isBusy, skippedGroups, setGroupsSkipped } = useHostConsole();
  const breakdown = useRollBreakdown();
  const { task, settled, lastRoll } = item;
  const groups = taskGroupKeys(item);
  const isSkipped = settled === null && groups.length > 0 && isTaskDone(item, skippedGroups);
  const isVisible = room.activeScene?.visibleTasks.some((visible) => visible.id === task?.id) ?? false;
  const toggleVisible = buildTaskVisibilityAction(item, !isVisible, locale);
  const applied = settled?.outcomes.find((outcome) => outcome.id === settled.applied?.outcomeId);
  const text = task ? pickLocalizedGameText(locale, task.textRu, task.textEn) : t("withoutTask");
  const tone = settled ? "border-emerald-500/50" : isSkipped ? "border-border opacity-70" : "border-border";

  return (
    <li className={`space-y-3 rounded-xl border p-3 ${tone}`}>
      <div className="space-y-1">
        <p className="flex flex-wrap items-center gap-2 text-xs">
          <span className={`${badgeClass} bg-accent/15 font-medium text-accent`}>
            {heroSlotLabel(task?.heroSlotId ?? null, room.lobby, locale) ?? t("group")}
          </span>
          {isVisible ? <span className="text-muted">{t("visible")}</span> : null}
        </p>
        <p className="whitespace-pre-wrap text-base leading-relaxed">{text}</p>
      </div>

      {lastRoll ? <p className="text-sm font-semibold">{breakdown(lastRoll.check)}</p> : null}
      {settled?.applied && applied ? (
        <AppliedOutcomeCard outcome={applied} eventId={settled.applied.eventId} />
      ) : isSkipped ? (
        <p className="text-sm text-muted">{t("skipped")}</p>
      ) : item.ways.length > 0 ? (
        <TaskRoll item={item} standInId={standInId} />
      ) : groups.length > 0 ? (
        <TaskOutcomes title={t("decision")} groups={item.groups} />
      ) : null}

      <div className="flex flex-wrap gap-2">
        {toggleVisible ? (
          <button type="button" className={buttonClass} disabled={isBusy} onClick={() => void run(toggleVisible)}>
            {isVisible ? t("hide") : t("show")}
          </button>
        ) : null}
        {settled || groups.length === 0 ? null : (
          <button type="button" className={buttonClass} disabled={isBusy} onClick={() => setGroupsSkipped(groups, !isSkipped)}>
            {isSkipped ? t("unskip") : t("skip")}
          </button>
        )}
      </div>
    </li>
  );
}
