"use client";

import { BusyLabel } from "@/components/shared/busy-label";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { ValidationIssueList } from "../editor/validation-issue-list";
import type { SaveError } from "@/ecosystems/living-chronicles/hooks/use-generation-save";
import { ProblemList } from "./problem-list";
import { primaryButtonClass } from "./styles";

type SaveStepProps = {
  hasExisting: boolean;
  /** Pictures of the saved scenes, deleted by the "replace" mode. */
  existingImageCount: number;
  canSave: boolean;
  isSaving: boolean;
  error: SaveError | null;
  onSave: (mode: "append" | "replace") => void;
  /** Dice data the "replace" mode overwrites too. */
  replaced?: { skills: boolean; relations: boolean };
};

export function SaveStep({ hasExisting, existingImageCount, canSave, isSaving, error, onSave, replaced }: SaveStepProps) {
  const t = useTranslations("generation.save");
  const te = useTranslations("gameEditor");
  const [isReplace, setIsReplace] = useState(false);
  let replaceLabel = replaced?.skills ? "replaceSkills" : "replace";
  if (replaced?.relations) replaceLabel = replaced.skills ? "replaceAll" : "replaceRelations";

  return (
    <div className="space-y-3">
      {hasExisting ? (
        <fieldset className="space-y-1">
          <legend className="text-xs text-muted">{t("mode")}</legend>
          {[false, true].map((value) => (
            <label key={String(value)} className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
              <input type="radio" checked={isReplace === value} onChange={() => setIsReplace(value)} />
              {t(value ? replaceLabel : "append")}
            </label>
          ))}
          {isReplace && existingImageCount > 0 ? (
            <p role="alert" className="text-sm text-amber-300">
              {t("imagesDeleted", { count: existingImageCount })}
            </p>
          ) : null}
        </fieldset>
      ) : null}
      {canSave ? null : <p className="text-xs text-muted">{t("notReady")}</p>}
      <button
        type="button"
        onClick={() => onSave(isReplace ? "replace" : "append")}
        disabled={!canSave || isSaving}
        className={`${primaryButtonClass} w-full`}
      >
        <BusyLabel isBusy={isSaving}>{t("button")}</BusyLabel>
      </button>
      {error ? (
        <div className="space-y-2">
          <p role="alert" className="text-sm text-red-400">
            {te.has(`errors.${error.code}`) ? te(`errors.${error.code}`) : t("failed")}
          </p>
          <ProblemList problems={error.problems} sceneKeys={[]} />
          <ValidationIssueList issues={error.issues} tone="error" />
        </div>
      ) : null}
    </div>
  );
}
