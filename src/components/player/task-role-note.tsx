"use client";

import type { SortedStageTask } from "@/components/player/use-task-sheet";
import { useTranslations } from "next-intl";

/** decide: this player acts; advise / offer: they may join in; read: another hero acts. */
export type TaskRole = "decide" | "advise" | "offer" | "read";

type TaskRoleNoteProps = {
  task: SortedStageTask;
  role: TaskRole;
  playerId?: string;
  ownHeroSlotId?: string;
  rollerNameOf: (playerId: string) => string;
  heroNameOf: (heroSlotId: string) => string;
};

/** Says in words what this player does in the task and who acts together with them. */
export function TaskRoleNote({ task, role, playerId, ownHeroSlotId, rollerNameOf, heroNameOf }: TaskRoleNoteProps) {
  const t = useTranslations("taskRoles");
  const { isOwn, rollerId, helperIds = [], isGroupRoll, partnerId, heroSlotId } = task;
  const isHelper = !isOwn && playerId !== undefined && helperIds.includes(playerId);
  const badge = isOwn ? t("own") : isHelper ? t("helping") : role === "advise" ? t("canAdvise") : role === "offer" ? t("canHelp") : null;

  const otherHelpers = helperIds.filter((id) => id !== playerId).map(rollerNameOf);
  const lines = [
    isOwn && heroSlotId && heroSlotId !== ownHeroSlotId ? t("standIn", { hero: heroNameOf(heroSlotId) }) : null,
    !isOwn && rollerId ? t("decides", { name: rollerNameOf(rollerId) }) : null,
    isGroupRoll
      ? isOwn
        ? t("groupRollOwn")
        : t("groupRoll")
      : isHelper
        ? t("helpCounts")
        : null,
    !isGroupRoll && otherHelpers.length > 0
      ? t(isOwn ? "helpersOwn" : "helpers", { names: otherHelpers.join(", ") })
      : null,
    partnerId && partnerId !== rollerId
      ? partnerId === playerId
        ? t("pairWithYou")
        : t(isOwn ? "pairOwn" : "pair", { name: rollerNameOf(partnerId) })
      : null,
  ].filter((line) => line !== null);
  if (!badge && lines.length === 0) return null;

  return (
    <div className="mb-1.5 space-y-0.5 text-xs">
      {badge ? (
        <p
          className={`inline-block rounded-md px-2 py-0.5 font-semibold ${
            isOwn ? "bg-accent text-background" : isHelper ? "bg-emerald-400/25 text-emerald-100" : "border border-dashed border-accent/60 text-accent"
          }`}
        >
          {badge}
        </p>
      ) : null}
      {lines.map((line) => (
        <p key={line} className="text-muted">
          {line}
        </p>
      ))}
    </div>
  );
}
