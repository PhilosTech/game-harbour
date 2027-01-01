"use client";

import type { SectionStatus } from "@/ecosystems/living-chronicles/game-check/section-states";
import { useTranslations } from "next-intl";

const ICON: Record<SectionStatus, string> = {
  done: "M5 12.5 10 17.5 19 7.5",
  fix: "M12 6v7.5M12 17.5v.01",
  open: "M9 6l6 6-6 6",
  locked: "M7 11h10v8H7zM9 11V8a3 3 0 0 1 6 0v3",
};
const TONE: Record<SectionStatus, string> = {
  done: "text-emerald-300",
  fix: "text-red-300",
  open: "text-accent",
  locked: "text-muted",
};

export function StageStatus({ status, isDirty }: { status: SectionStatus; isDirty: boolean }) {
  const t = useTranslations("stages");
  return (
    <span className={`flex shrink-0 items-center gap-1.5 text-xs ${isDirty ? "text-amber-300" : TONE[status]}`}>
      <span className={isDirty || status === "fix" ? "" : "sr-only sm:not-sr-only"}>
        {t(isDirty ? "dirty" : `status.${status}`)}
      </span>
      <svg
        viewBox="0 0 24 24"
        className="size-5"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        <path d={ICON[status]} />
      </svg>
    </span>
  );
}
