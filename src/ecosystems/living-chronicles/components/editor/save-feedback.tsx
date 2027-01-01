"use client";

import type { ValidationIssueDto } from "@/ecosystems/living-chronicles/types/game-state-dto";
import { useTranslations } from "next-intl";
import { ValidationIssueList } from "./validation-issue-list";

type SaveFeedbackProps = {
  error: string | null;
  issues: ValidationIssueDto[];
  warnings: ValidationIssueDto[];
  isSaved: boolean;
};

/** Blocking issues, warnings and the save result under an editor section. */
export function SaveFeedback({ error, issues, warnings, isSaved }: SaveFeedbackProps) {
  const t = useTranslations("gameEditor");
  if (!error && issues.length === 0 && warnings.length === 0 && !isSaved) return null;
  return (
    <div className="space-y-3">
      <ValidationIssueList issues={issues} tone="error" />
      <ValidationIssueList issues={warnings} tone="warning" />
      {error ? (
        <p className="text-sm text-red-400" role="alert">
          {error}
        </p>
      ) : null}
      {isSaved ? (
        <p className="text-sm text-emerald-300" role="status">
          {t("saved")}
        </p>
      ) : null}
    </div>
  );
}
