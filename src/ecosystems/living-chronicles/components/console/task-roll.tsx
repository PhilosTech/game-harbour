"use client";

import { useTranslations } from "next-intl";
import { useRollHelper } from "@/ecosystems/living-chronicles/hooks/use-roll-helper";
import { buildTaskVisibilityAction, listTaskChoices } from "@/ecosystems/living-chronicles/lib/console/console-actions";
import { traitLabelFor } from "@/ecosystems/living-chronicles/lib/console/console-labels";
import { isRequestFor, type ConsoleTask } from "@/ecosystems/living-chronicles/lib/console/console-tasks";
import { hasAddOn } from "@/session-engine/room-add-ons";
import { AppliedOutcomeCard } from "./applied-outcome-card";
import { useHostConsole } from "./console-context";
import { buttonClass, primaryButtonClass } from "./console-styles";
import { DicePlanControls } from "./dice-plan-controls";
import { DiceQuickToggles } from "./dice-quick-toggles";
import { PendingRoll } from "./pending-roll";
import { RollAddOns } from "./roll-add-ons";
import { RollParticipants } from "./roll-participants";
import { RollPreviewLine } from "./roll-preview-line";
import { RollRoleNotice } from "./roll-role-notice";
import { RollerSelect } from "./roller-select";
import { TaskOutcomes } from "./task-outcomes";
import { TaskWays } from "./task-ways";

/** Choose a way, ask for the roll; the server applies the outcome. Stays mounted after it, so a reroll keeps the setup. */
export function TaskRoll({ item, standInId }: { item: ConsoleTask; standInId: string | null }) {
  const t = useTranslations("hostConsole.tasks");
  const tr = useTranslations("hostConsole.roll");
  const tAddOns = useTranslations("addOns.console");
  const { room, scene, locale, run, isBusy } = useHostConsole();
  const visibleTask = room.activeScene?.visibleTasks.find((task) => task.id === item.task?.id);
  const chosenIndex = visibleTask?.chosenOption;
  const chosenWayId = chosenIndex === undefined ? null : (listTaskChoices(item, locale)[chosenIndex]?.id ?? null);
  const helper = useRollHelper(room, scene?.scene.sceneKey ?? "", item.ways, {
    standInId,
    checkId: chosenWayId ?? item.ways.find((way) => way.group === item.lastRoll?.check.group)?.id,
    playerId: item.lastRoll?.check.playerId,
  });
  const pending = room.pendingCheck;

  const applied = item.settled?.outcomes.find((outcome) => outcome.id === item.settled?.applied?.outcomeId);
  if (item.settled?.applied && applied) {
    const traitLabel = traitLabelFor(helper.traitKey, room.game, room.lobby, locale);
    const request = pending ? null : helper.buildDraft(traitLabel, false);
    return (
      <AppliedOutcomeCard
        outcome={applied}
        eventId={item.settled.applied.eventId}
        reroll={request ? { type: "check_requested", request } : null}
        standIn={helper.isUnclaimedRole ? { heroSlotId: helper.check?.heroSlotId ?? null, playerId: helper.playerId } : null}
      />
    );
  }
  const ownRequest = [pending, room.pairedCheck].find((request) => isRequestFor(item, request));
  if (ownRequest) return <PendingRoll request={ownRequest} />;
  if (room.players.length === 0) return <p className="text-sm text-muted">{tr("noPlayers")}</p>;

  const canRollAlongside =
    pending !== null &&
    hasAddOn(room.game, "PAIR_TASKS") &&
    room.pairedCheck === null &&
    pending.playerId !== helper.playerId;
  const isDisabled = isBusy || !helper.playerId || (pending !== null && !canRollAlongside);
  const isShown = visibleTask !== undefined;
  const showTask = isShown ? null : buildTaskVisibilityAction(item, true, locale);

  const send = (rolledByHost: boolean) => {
    const traitLabel = traitLabelFor(helper.traitKey, room.game, room.lobby, locale);
    const request = helper.buildDraft(traitLabel, rolledByHost);
    // Players must see what the roll is for.
    if (request) void run(...(showTask ? [showTask] : []), { type: "check_requested", request, ...(canRollAlongside ? { alongside: true } : {}) });
  };

  return (
    <div className="space-y-3">
      <TaskWays item={item} chosenId={chosenWayId} selectedId={helper.checkId} onSelect={helper.selectCheck} />
      <RollRoleNotice helper={helper} />
      {helper.hasBoundRoller ? null : <RollerSelect helper={helper} />}
      <RollPreviewLine helper={helper} />
      <DiceQuickToggles helper={helper} />
      <RollAddOns helper={helper} offeredIds={visibleTask?.helpers ?? []} />
      <div className="flex flex-wrap gap-2">
        <button type="button" className={primaryButtonClass} disabled={isDisabled} onClick={() => send(false)}>
          {tr("request")}
        </button>
        <button type="button" className={buttonClass} disabled={isDisabled} onClick={() => send(true)}>
          {tr("rollForPlayer")}
        </button>
      </div>
      {pending ? (
        <p className="text-xs text-muted">{canRollAlongside ? tAddOns("alongside") : t("otherPending")}</p>
      ) : null}
      <details>
        <summary className="flex min-h-11 cursor-pointer items-center text-sm text-muted">{t("conditions")}</summary>
        <RollParticipants helper={helper} />
        <DicePlanControls helper={helper} />
      </details>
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
