"use client";

import { useTranslations } from "next-intl";
import { buildTaskVisibilityAction, listTaskChoices } from "@/ecosystems/living-chronicles/lib/console/console-actions";
import { heroSlotLabel } from "@/ecosystems/living-chronicles/lib/console/console-labels";
import { isTaskDone, taskGroupKeys, type ConsoleTask } from "@/ecosystems/living-chronicles/lib/console/console-tasks";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import { findPair } from "@/session-engine/room-add-ons";
import { AppliedOutcomeCard } from "./applied-outcome-card";
import { useHostConsole } from "./console-context";
import { badgeClass, buttonClass } from "./console-styles";
import { useRollBreakdown } from "./roll-result";
import { TaskOutcomes } from "./task-outcomes";
import { TaskRoll } from "./task-roll";

/** One task from the action to its consequence. */
export function TaskCard({ item, standInId }: { item: ConsoleTask; standInId: string | null }) {
  const t = useTranslations("hostConsole.tasks");
  const tAddOns = useTranslations("addOns.console");
  const { room, scene, locale, run, isBusy, skippedGroups, setGroupsSkipped } = useHostConsole();
  const breakdown = useRollBreakdown();
  const { task, settled, lastRoll } = item;
  const groups = taskGroupKeys(item);
  const isSkipped = settled === null && groups.length > 0 && isTaskDone(item, skippedGroups);
  const isVisible = room.activeScene?.visibleTasks.some((visible) => visible.id === task?.id) ?? false;
  const toggleVisible = buildTaskVisibilityAction(item, !isVisible, locale);
  const applied = settled?.outcomes.find((outcome) => outcome.id === settled.applied?.outcomeId);
  const pair = scene && task?.key ? findPair(room.game, scene.scene.sceneKey) : [];
  const partnerKey = task?.key && pair.includes(task.key) ? pair.find((key) => key !== task.key) : undefined;
  const partner = scene?.scene.tasks.find((other) => partnerKey && other.key === partnerKey);
  const votes = Object.values(room.activeScene?.visibleTasks.find((visible) => visible.id === task?.id)?.votes ?? {});
  const voteLines = listTaskChoices(item, locale).map((choice, index) =>
    tAddOns("voteLine", { option: choice.label, count: votes.filter((vote) => vote === index).length }),
  );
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
          {partner ? (
            <span className="text-accent">
              {tAddOns("pairWith", { hero: heroSlotLabel(partner.heroSlotId, room.lobby, locale) ?? t("group") })}
            </span>
          ) : null}
        </p>
        <p className="whitespace-pre-wrap text-base leading-relaxed">{text}</p>
        {votes.length > 0 ? <p className="text-sm">{tAddOns("votes", { votes: voteLines.join(", ") })}</p> : null}
      </div>

      {lastRoll ? <p className="text-sm font-semibold">{breakdown(lastRoll.check)}</p> : null}
      {isSkipped ? (
        <p className="text-sm text-muted">{t("skipped")}</p>
      ) : item.ways.length > 0 ? (
        <TaskRoll item={item} standInId={standInId} />
      ) : settled?.applied && applied ? (
        <AppliedOutcomeCard outcome={applied} eventId={settled.applied.eventId} />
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
