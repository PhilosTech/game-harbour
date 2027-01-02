"use client";

import { HelpOffer, type OfferHelp } from "@/components/player/help-offer";
import { TaskOptions, type ChooseWay } from "@/components/player/task-options";
import { TaskRoleNote, type TaskRole } from "@/components/player/task-role-note";
import { TaskVote } from "@/components/player/task-vote";
import type { SortedStageTask } from "@/components/player/use-task-sheet";
import { useTranslations } from "next-intl";

export type TaskCardContext = {
  ownHeroSlotId?: string;
  claimedHeroSlotIds?: string[];
  /** Undefined while this player is asked to roll: the ways are only listed. */
  onChooseWay?: ChooseWay;
  isWaitingForRoll?: boolean;
  playerId?: string;
  /** Group tasks are put to the vote on the phones. */
  canVote?: boolean;
  onOfferHelp?: OfferHelp;
  /** Heroes this one is in conflict with. */
  helplessHeroSlotIds?: string[];
  rollerNameOf: (playerId: string) => string;
  heroNameOf: (heroSlotId: string) => string;
};

function roleIn(task: SortedStageTask, context: TaskCardContext): TaskRole {
  const { claimedHeroSlotIds = [], onChooseWay, playerId, canVote, onOfferHelp, helplessHeroSlotIds = [] } = context;
  const { heroSlotId, helperIds = [], chosenOption, options = [] } = task;
  const isUnclaimedRole = !task.rollerId && heroSlotId && !claimedHeroSlotIds.includes(heroSlotId);
  if (task.isOwn || isUnclaimedRole) return "decide";
  if (chosenOption !== undefined || !playerId) return "read";
  if (!heroSlotId) return canVote && onChooseWay && options.length > 1 ? "advise" : "read";
  return onOfferHelp && !helplessHeroSlotIds.includes(heroSlotId) && !helperIds.includes(playerId) ? "offer" : "read";
}

/** One task as this player sees it: their part in it, the text and what they can do. */
export function SceneTaskCard({ task, context }: { task: SortedStageTask; context: TaskCardContext }) {
  const t = useTranslations("playerStage");
  const tRoles = useTranslations("taskRoles");
  const { onChooseWay, onOfferHelp, playerId, helplessHeroSlotIds = [] } = context;
  const role = roleIn(task, context);
  const isHelpless = Boolean(
    onOfferHelp && !task.isOwn && task.heroSlotId && helplessHeroSlotIds.includes(task.heroSlotId),
  );

  return (
    <li
      className={`rounded-xl border px-3 py-2.5 ${
        task.isDone
          ? "border-border bg-white/5 opacity-60"
          : task.isOwn
            ? "border-accent bg-accent/15"
            : "border-border bg-white/5"
      }`}
    >
      {task.isDone ? (
        <p className="mb-1 text-xs font-semibold text-emerald-300">✓ {t("taskDone")}</p>
      ) : (
        <TaskRoleNote
          task={task}
          role={role}
          playerId={playerId}
          ownHeroSlotId={context.ownHeroSlotId}
          rollerNameOf={context.rollerNameOf}
          heroNameOf={context.heroNameOf}
        />
      )}
      <p className="whitespace-pre-wrap text-base leading-relaxed">{task.text}</p>
      {task.isDone ? null : role === "advise" && onChooseWay ? (
        <TaskVote task={task} onVote={onChooseWay} />
      ) : (
        <TaskOptions
          task={task}
          isWaitingForRoll={context.isWaitingForRoll}
          onChoose={role === "decide" ? onChooseWay : undefined}
        />
      )}
      {role === "offer" && onOfferHelp && playerId && !task.isDone ? (
        <HelpOffer taskId={task.id} isOffered={task.helpers?.includes(playerId) ?? false} onOffer={onOfferHelp} />
      ) : null}
      {isHelpless && !task.isDone ? <p className="mt-2 text-sm text-muted">{tRoles("conflict")}</p> : null}
    </li>
  );
}
