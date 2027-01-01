"use client";

import type { SectionStatus } from "@/ecosystems/living-chronicles/game-check/section-states";
import type { SectionId } from "@/ecosystems/living-chronicles/game-check/sections";
import { sectionElementId } from "@/ecosystems/living-chronicles/hooks/use-game-stages";
import type { ReactNode } from "react";
import { StageStatus } from "./stage-status";

type StageRowProps = {
  id: SectionId;
  /** Absent for the blocks inside the review stage. */
  number?: number;
  title: string;
  /** Short result, shown while the block is closed. */
  summary: string;
  status: SectionStatus;
  isOpen: boolean;
  isDirty: boolean;
  onToggle: () => void;
  children: ReactNode;
};

/** The body is mounted only while open, so reopening always starts from the saved game. */
export function StageRow({ id, number, title, summary, status, isOpen, isDirty, onToggle, children }: StageRowProps) {
  const bodyId = `${sectionElementId(id)}-body`;
  const isLocked = status === "locked";
  const Heading = number === undefined ? "h3" : "h2";
  return (
    <li
      id={sectionElementId(id)}
      className={`scroll-mt-3 rounded-2xl border bg-card ${isOpen ? "border-accent/60" : "border-border"}`}
    >
      <Heading>
        <button
          type="button"
          onClick={onToggle}
          disabled={isLocked}
          aria-expanded={isOpen}
          aria-controls={isOpen ? bodyId : undefined}
          className="flex min-h-14 w-full items-center gap-3 rounded-2xl px-5 py-3 text-left disabled:cursor-not-allowed disabled:opacity-60"
        >
          {number === undefined ? null : <span className="font-display text-xl text-accent">{number}</span>}
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">{title}</span>
            {isOpen || isLocked || !summary ? null : <span className="block text-sm text-muted">{summary}</span>}
          </span>
          <StageStatus status={status} isDirty={isDirty} />
        </button>
      </Heading>
      {isOpen ? (
        <div id={bodyId} className="border-t border-border p-5">
          {children}
        </div>
      ) : null}
    </li>
  );
}
