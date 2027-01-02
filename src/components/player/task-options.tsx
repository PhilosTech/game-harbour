"use client";

import { BusyDots } from "@/components/shared/busy-dots";
import { BusyLabel } from "@/components/shared/busy-label";
import type { VisibleSceneTask } from "@/types/scene-play-state";
import { useTranslations } from "next-intl";
import { useState } from "react";

export type ChooseWay = (taskId: string, optionIndex: number) => Promise<{ ok: boolean }>;

/** choose: this player decides and confirms; vote: one tap tells the group; list: only to read. */
export type TaskOptionsMode = "choose" | "vote" | "list";

type TaskOptionsProps = {
  task: Pick<VisibleSceneTask, "id" | "options" | "chosenOption" | "voteCounts">;
  mode: TaskOptionsMode;
  /** Another hero is rolling: a choice can be made, but not confirmed yet. */
  isWaitingForRoll?: boolean;
  onChoose?: ChooseWay;
};

const optionClass =
  "flex min-h-11 w-full items-center gap-2 rounded-xl border px-3 py-2 text-left focus-visible:outline-2 focus-visible:outline-accent";

/** Ways to do a task; the host sees the player's choice at once. */
export function TaskOptions({ task, mode, isWaitingForRoll = false, onChoose }: TaskOptionsProps) {
  const t = useTranslations("playerStage");
  const tAddOns = useTranslations("addOns.player");
  const [hasFailed, setHasFailed] = useState(false);
  const [busyIndex, setBusyIndex] = useState<number | null>(null);
  const [pickedIndex, setPickedIndex] = useState<number | null>(null);
  const { options = [], chosenOption, voteCounts } = task;
  if (options.length === 0) return null;

  if (!onChoose || mode === "list") {
    return (
      <ul className="mt-2 list-disc space-y-0.5 pl-5 text-sm">
        {options.map((option, index) =>
          option ? (
            <li key={index} className={index === chosenOption ? "font-semibold text-accent" : undefined}>
              {option}
            </li>
          ) : null,
        )}
      </ul>
    );
  }

  const send = async (index: number) => {
    setBusyIndex(index);
    const { ok } = await onChoose(task.id, index);
    setHasFailed(!ok);
    setBusyIndex(null);
    if (ok) setPickedIndex(null);
  };

  const isVote = mode === "vote";
  const isOnly = options.length === 1;
  const confirmIndex = isVote ? null : isOnly ? 0 : pickedIndex;
  const isBusy = busyIndex !== null;

  return (
    <div className="mt-2 space-y-2 text-sm">
      {confirmIndex !== null ? (
        <>
          {options[confirmIndex] ? (
            <p className="rounded-xl border border-accent bg-accent/25 px-3 py-2 font-semibold">{options[confirmIndex]}</p>
          ) : null}
          <div className="flex gap-2">
            {isOnly ? null : (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => setPickedIndex(null)}
                className="min-h-12 flex-1 rounded-xl border border-border bg-white/5 px-3 focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-60"
              >
                {t("taskChoiceBack")}
              </button>
            )}
            <button
              type="button"
              disabled={isBusy || isWaitingForRoll}
              onClick={() => void send(confirmIndex)}
              className="min-h-12 flex-1 rounded-xl bg-accent px-3 font-bold text-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-60"
            >
              <BusyLabel isBusy={isBusy}>{t("taskChoiceConfirm")}</BusyLabel>
            </button>
          </div>
          {isWaitingForRoll ? (
            <p role="status" className="text-muted">
              {t("taskChoiceWait")}
            </p>
          ) : null}
        </>
      ) : (
        <>
          <p className="text-muted">{isVote ? tAddOns("vote") : t("taskOptions")}</p>
          {options.map((option, index) => (
            <button
              key={index}
              type="button"
              aria-pressed={index === chosenOption}
              onClick={() => (isVote ? void send(index) : setPickedIndex(index))}
              disabled={isBusy}
              className={`${optionClass} ${
                index === chosenOption ? "border-accent bg-accent/25 font-semibold" : "border-border bg-white/5"
              }`}
            >
              <span aria-hidden>{index === chosenOption ? "●" : "○"}</span>
              <span className="min-w-0 flex-1">{option}</span>
              {busyIndex === index ? <BusyDots className="text-accent" /> : null}
              {voteCounts?.[index] ? (
                <span className="tabular-nums" aria-label={tAddOns("voteCount", { count: voteCounts[index] })}>
                  {voteCounts[index]}
                </span>
              ) : null}
            </button>
          ))}
        </>
      )}
      {hasFailed ? (
        <p role="alert" className="text-red-300">
          {t("taskChoiceFailed")}
        </p>
      ) : null}
    </div>
  );
}
