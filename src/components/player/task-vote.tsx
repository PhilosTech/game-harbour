"use client";

import { BusyDots } from "@/components/shared/busy-dots";
import type { ChooseWay } from "@/components/player/task-options";
import type { VisibleSceneTask } from "@/types/scene-play-state";
import { useTranslations } from "next-intl";
import { useState } from "react";

type TaskVoteProps = {
  task: Pick<VisibleSceneTask, "id" | "options" | "ownVote" | "voteCounts">;
  onVote: ChooseWay;
};

/** Advice to the hero who decides: one tap, and it can be changed until they confirm. */
export function TaskVote({ task, onVote }: TaskVoteProps) {
  const t = useTranslations("addOns.player");
  const [busyIndex, setBusyIndex] = useState<number | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const { options = [], ownVote, voteCounts } = task;

  const send = async (index: number) => {
    setBusyIndex(index);
    const { ok } = await onVote(task.id, index);
    setHasFailed(!ok);
    setBusyIndex(null);
  };

  return (
    <div className="mt-2 space-y-2 text-sm">
      <p className="font-semibold text-accent">{ownVote === undefined ? t("vote") : t("voteSent")}</p>
      {options.map((option, index) => {
        const isOwn = index === ownVote;
        const count = voteCounts?.[index] ?? 0;
        return (
          <button
            key={index}
            type="button"
            aria-pressed={isOwn}
            onClick={() => void send(index)}
            disabled={busyIndex !== null}
            className={`flex min-h-11 w-full items-center gap-2 rounded-xl border border-dashed px-3 py-2 text-left focus-visible:outline-2 focus-visible:outline-accent ${
              isOwn ? "border-accent bg-accent/25 font-semibold" : "border-border bg-white/5"
            }`}
          >
            <span className="min-w-0 flex-1">{option}</span>
            {busyIndex === index ? <BusyDots className="text-accent" /> : null}
            {count > 0 ? <span className="shrink-0 text-xs text-muted">{t("voteCount", { count })}</span> : null}
          </button>
        );
      })}
      {hasFailed ? (
        <p role="alert" className="text-red-300">
          {t("helpFailed")}
        </p>
      ) : null}
    </div>
  );
}
