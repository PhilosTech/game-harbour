"use client";

import type { ValidationIssueDto } from "@/ecosystems/living-chronicles/types/game-state-dto";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { sendEditorRequest } from "./editor-request";

type SaveResponse = { warnings: ValidationIssueDto[] };

/** Save state shared by editor sections: blocking issues, warnings and a readable error. */
export function useEditorSave(initialWarnings: ValidationIssueDto[] = []) {
  const t = useTranslations("gameEditor");
  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [issues, setIssues] = useState<ValidationIssueDto[]>([]);
  const [warnings, setWarnings] = useState(initialWarnings);

  const send = async <T extends SaveResponse>(url: string, method: "PUT" | "PATCH", body: unknown) => {
    setIsSaving(true);
    setIsSaved(false);
    setError(null);
    setIssues([]);
    const result = await sendEditorRequest<T>(url, method, body);
    setIsSaving(false);

    if (!result.ok) {
      setIssues(result.issues);
      const key = `errors.${result.code}`;
      setError(result.issues.length > 0 ? null : result.code && t.has(key) ? t(key) : t("errors.SAVE_FAILED"));
      return null;
    }
    setWarnings(result.data.warnings);
    setIsSaved(true);
    return result.data;
  };

  return { send, isSaving, isSaved, error, issues, warnings, setError };
}
