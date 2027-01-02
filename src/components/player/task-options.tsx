"use client";

import { BusyDots } from "@/components/shared/busy-dots";
import type { VisibleSceneTask } from "@/types/scene-play-state";
import { useTranslations } from "next-intl";
import { useState } from "react";

export type ChooseWay = (taskId: string, optionIndex: number) => Promise<{ ok: boolean }>;

type TaskOptionsProps = {
  task: Pick<VisibleSceneTask, "id" | "options" | "chosenOption" | "voteCounts">;
  /** A group decision: everyone picks, the host sees the count. */
  isVote?: boolean;
  /** Undefined when this player cannot choose: the ways are only listed. */
  onChoose?: ChooseWay;
};

/** Ways to do a task; the host sees the player's choice at once. */
export function TaskOptions({ task, isVote = false, onChoose }: TaskOptionsProps) {
  const t = useTranslations("playerStage");
  const tAddOns = useTranslations("addOns.player");
  const [hasFailed, setHasFailed] = useState(false);
  const [busyIndex, setBusyIndex] = useState<number | null>(null);
  const { options = [], chosenOption, voteCounts } = task;
  if (options.length === 0) return null;

  if (!onChoose || options.length === 1) {
    return (
      <ul className="mt-2 list-disc space-y-0.5 pl-5 text-sm">
        {options.map((option, index) => (
          <li key={index} className={index === chosenOption ? "font-semibold text-accent" : undefined}>
            {option}
          </li>
        ))}
      </ul>
    );
  }

  const choose = async (index: number) => {
    setBusyIndex(index);
    const { ok } = await onChoose(task.id, index);
    setHasFailed(!ok);
    setBusyIndex(null);
  };

  return (
    <div className="mt-2 space-y-2 text-sm">
      <p className="text-muted">{isVote ? tAddOns("vote") : t("taskOptions")}</p>
      {options.map((option, index) => (
        <button
          key={index}
          type="button"
          aria-pressed={index === chosenOption}
          onClick={() => void choose(index)}
          disabled={busyIndex !== null}
          className={`flex min-h-11 w-full items-center gap-2 rounded-xl border px-3 py-2 text-left focus-visible:outline-2 focus-visible:outline-accent ${
            index === chosenOption ? "border-accent bg-accent/25 font-semibold" : "border-border bg-white/5"
          }`}
        >
          <span aria-hidden>{index === chosenOption ? "●" : "○"}</span>
          <span className="min-w-0 flex-1">{option}</span>
          {busyIndex === index ? <BusyDots className="text-accent" /> : null}
          {isVote && voteCounts?.[index] ? (
            <span className="tabular-nums" aria-label={tAddOns("voteCount", { count: voteCounts[index] })}>
              {voteCounts[index]}
            </span>
          ) : null}
        </button>
      ))}
      {hasFailed ? (
        <p role="alert" className="text-red-300">
          {t("taskChoiceFailed")}
        </p>
      ) : null}
    </div>
  );
}
