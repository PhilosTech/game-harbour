"use client";

import { useTranslations } from "next-intl";
import { useId } from "react";
import { buildTaskVisibilityAction, listTaskChoices } from "@/ecosystems/living-chronicles/lib/console/console-actions";
import { isTaskDone, taskGroupKeys, type ConsoleTask } from "@/ecosystems/living-chronicles/lib/console/console-tasks";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import { AppliedOutcomeCard } from "./applied-outcome-card";
import { useHostConsole } from "./console-context";
import { buttonClass, primaryButtonClass } from "./console-styles";
import { RollSummary } from "./roll-summary";
import { TaskCardHeader } from "./task-card-header";
import { TaskOutcomes } from "./task-outcomes";
import { TaskPlan } from "./task-plan";
import { TaskRoll } from "./task-roll";

type TaskCardProps = {
  item: ConsoleTask;
  standInId: string | null;
  isOpen: boolean;
  onToggle: () => void;
};

/** One task from the action to its consequence. */
export function TaskCard({ item, standInId, isOpen, onToggle }: TaskCardProps) {
  const bodyId = useId();
  const t = useTranslations("hostConsole.tasks");
  const tRoll = useTranslations("hostConsole.roll");
  const tAddOns = useTranslations("addOns.console");
  const { room, locale, run, isBusy, skippedGroups, setGroupsSkipped, unseenRollIds } = useHostConsole();
  const { task, settled, lastRoll } = item;
  const isRolling = lastRoll !== null && unseenRollIds.includes(lastRoll.check.requestId);
  const groups = taskGroupKeys(item);
  const isSkipped = settled === null && groups.length > 0 && isTaskDone(item, skippedGroups);
  const visibleTask = room.activeScene?.visibleTasks.find((visible) => visible.id === task?.id);
  // Without the ids a choice on the phone cannot lead to a roll, so the task has to be shown again.
  const shown = item.ways.length > 0 && !visibleTask?.optionIds ? undefined : visibleTask;
  const toggleVisible = buildTaskVisibilityAction(item, !shown, locale);
  const applied = settled?.outcomes.find((outcome) => outcome.id === settled.applied?.outcomeId);
  const votes = Object.values(visibleTask?.votes ?? {});
  const voteLines = listTaskChoices(item, locale).map((choice, index) =>
    tAddOns("voteLine", { option: choice.label, count: votes.filter((vote) => vote === index).length }),
  );
  const text = task ? pickLocalizedGameText(locale, task.textRu, task.textEn) : t("withoutTask");
  const chosenOutcomeId =
    visibleTask?.chosenOption === undefined ? null : (listTaskChoices(item, locale)[visibleTask.chosenOption]?.id ?? null);
  const skipButton =
    settled || groups.length === 0 ? null : (
      <button type="button" className={buttonClass} disabled={isBusy} onClick={() => setGroupsSkipped(groups, !isSkipped)}>
        {isSkipped ? t("unskip") : t("skip")}
      </button>
    );
  const tone = isSkipped ? "border-border opacity-70" : "border-border";

  return (
    <li className={`space-y-3 rounded-xl border px-3 pb-3 pt-1 ${tone}`}>
      <div>
        <TaskCardHeader item={item} bodyId={bodyId} isOpen={isOpen} onToggle={onToggle} />
        <p className={`whitespace-pre-wrap text-base leading-relaxed ${isOpen ? "" : "line-clamp-2 text-muted"}`}>{text}</p>
        {isOpen && votes.length > 0 ? <p className="text-sm">{tAddOns("votes", { votes: voteLines.join(", ") })}</p> : null}
      </div>

      <div id={bodyId} hidden={!isOpen} className="space-y-3">
        {isRolling ? (
          <p role="status" className="rounded-xl border border-accent/60 p-3 text-sm">
            {tRoll("rolling")}
          </p>
        ) : lastRoll ? (
          <RollSummary check={lastRoll.check} />
        ) : null}
        {isRolling ? null : isSkipped ? (
          <>
            <p className="text-sm text-muted">{t("skipped")}</p>
            <div className="flex flex-wrap gap-2">{skipButton}</div>
          </>
        ) : item.ways.length > 0 ? (
          <TaskRoll item={item} standInId={standInId} shown={shown} skipButton={skipButton} />
        ) : settled?.applied && applied ? (
          <AppliedOutcomeCard outcome={applied} eventId={settled.applied.eventId} />
        ) : (
          <>
            <TaskPlan item={item} />
            <div className="flex flex-wrap gap-2">
              {toggleVisible ? (
                <button
                  type="button"
                  className={shown ? buttonClass : primaryButtonClass}
                  disabled={isBusy}
                  onClick={() => void run(toggleVisible)}
                >
                  {shown ? t("hide") : t("show")}
                </button>
              ) : null}
              {skipButton}
            </div>
            {groups.length > 0 ? <TaskOutcomes title={t("decision")} groups={item.groups} suggestedId={chosenOutcomeId} /> : null}
          </>
        )}
      </div>
    </li>
  );
}
