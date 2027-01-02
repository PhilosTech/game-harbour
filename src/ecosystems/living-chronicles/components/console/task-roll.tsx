"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { useTaskRoll } from "@/ecosystems/living-chronicles/hooks/use-task-roll";
import { buildTaskVisibilityAction } from "@/ecosystems/living-chronicles/lib/console/console-actions";
import { playerLabel } from "@/ecosystems/living-chronicles/lib/console/console-labels";
import { isRequestFor, type ConsoleTask } from "@/ecosystems/living-chronicles/lib/console/console-tasks";
import type { VisibleSceneTask } from "@/types/scene-play-state";
import { AppliedOutcomeCard } from "./applied-outcome-card";
import { useHostConsole } from "./console-context";
import { buttonClass, primaryButtonClass } from "./console-styles";
import { PendingRoll } from "./pending-roll";
import { RollRoleNotice } from "./roll-role-notice";
import { TaskConditions } from "./task-conditions";
import { TaskFallback } from "./task-fallback";
import { TaskOutcomes } from "./task-outcomes";
import { TaskPlan } from "./task-plan";
import { TaskWays } from "./task-ways";

type TaskRollProps = {
  item: ConsoleTask;
  standInId: string | null;
  /** The task as players see it; undefined until the host shows it. */
  shown: VisibleSceneTask | undefined;
  skipButton: ReactNode;
};

/** A task with dice: the host sets the conditions and shows it, the player chooses and rolls. */
export function TaskRoll({ item, standInId, shown, skipButton }: TaskRollProps) {
  const t = useTranslations("hostConsole.tasks");
  const tr = useTranslations("hostConsole.roll");
  const { room, locale, run, isBusy } = useHostConsole();
  const roll = useTaskRoll(item, standInId);
  const { controls, ways, prepare } = roll;
  const chosenId = shown?.chosenOption === undefined ? null : (shown.optionIds?.[shown.chosenOption] ?? null);
  const player = room.players.find((entry) => entry.id === controls.playerId);

  const applied = item.settled?.outcomes.find((outcome) => outcome.id === item.settled?.applied?.outcomeId);
  if (item.settled?.applied && applied) {
    const rolledWay =
      ways.find(({ way }) => way.id === chosenId && way.group === item.lastRoll?.check.group) ??
      ways.find(({ way }) => way.group === item.lastRoll?.check.group);
    return (
      <AppliedOutcomeCard
        outcome={applied}
        eventId={item.settled.applied.eventId}
        reroll={rolledWay && !room.pendingCheck ? { type: "check_requested", request: rolledWay.draft } : null}
        standIn={roll.isUnclaimedRole ? { heroSlotId: controls.check?.heroSlotId ?? null, playerId: controls.playerId } : null}
      />
    );
  }

  const request = [room.pendingCheck, room.pairedCheck].find((entry) => isRequestFor(item, entry));
  if (request) {
    const way = ways.find((entry) => entry.way.id === request.checkId);
    return (
      <PendingRoll
        request={request}
        rollForPlayer={way ? { type: "check_requested", request: { ...way.draft, rolledByHost: true } } : null}
      />
    );
  }
  if (!player) return <p className="text-sm text-muted">{tr("noPlayers")}</p>;

  const show = buildTaskVisibilityAction(item, true, locale);
  const hide = buildTaskVisibilityAction(item, false, locale);

  return (
    <div className="space-y-3">
      <RollRoleNotice controls={controls} isUnclaimedRole={roll.isUnclaimedRole} />
      <TaskPlan item={item} controls={controls} />
      <TaskConditions roll={roll} offeredIds={shown?.helpers ?? []} />
      {shown ? (
        <p role="status" className="rounded-xl border border-accent/60 p-3 text-sm">
          {t("choosing", { player: playerLabel(player, locale) })}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {shown && hide ? (
          <button type="button" className={buttonClass} disabled={isBusy} onClick={() => void run(hide)}>
            {t("hide")}
          </button>
        ) : show ? (
          <button
            type="button"
            className={primaryButtonClass}
            disabled={isBusy}
            onClick={() => void run(...(prepare ? [prepare] : []), show)}
          >
            {t("show")}
          </button>
        ) : null}
        {skipButton}
      </div>
      <TaskWays item={item} ways={ways} />
      {room.pendingCheck ? null : <TaskFallback ways={ways} isHostLed={show === null} />}
      {item.lastRoll ? (
        <TaskOutcomes
          title={t("applyByHand")}
          groups={item.groups.filter((group) => group.group === item.lastRoll?.check.group)}
          suggestedId={item.lastRoll.check.suggestedOutcomeId}
        />
      ) : null}
    </div>
  );
}
