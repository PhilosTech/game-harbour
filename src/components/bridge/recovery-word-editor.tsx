"use client";

import { BusyLabel } from "@/components/shared/busy-label";
import { useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";
import { FieldStatus } from "@/components/shared/field-status";
import { TextField } from "@/components/shared/text-field";

type RecoveryWordEditorProps = {
  word: string | null;
  onSave: (word: string) => Promise<boolean>;
};

const buttonClass =
  "min-h-11 rounded-xl border border-border px-3 text-sm hover:border-accent disabled:opacity-60";

export function RecoveryWordEditor({ word, onSave }: RecoveryWordEditorProps) {
  const t = useTranslations("bridge");
  const [isShown, setIsShown] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [result, setResult] = useState<"saving" | "saved" | "failed" | null>(null);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = String(new FormData(event.currentTarget).get("word") ?? "");
    setResult("saving");
    const isSaved = await onSave(value.trim());
    setResult(isSaved ? "saved" : "failed");
    if (isSaved) setIsEditing(false);
  };

  return (
    <div className="space-y-2">
      {isEditing ? (
        <form onSubmit={onSubmit} className="space-y-2">
          <TextField
            label={t("recoveryWord")}
            hint={t("recoveryWordHint")}
            name="word"
            required
            minLength={3}
            maxLength={64}
            autoComplete="off"
            autoFocus
          />
          <button type="submit" disabled={result === "saving"} className={buttonClass}>
            <BusyLabel isBusy={result === "saving"}>{t("save")}</BusyLabel>
          </button>
        </form>
      ) : (
        <>
          <p className="text-sm text-muted">{t("recoveryWord")}</p>
          <div className="flex flex-wrap items-center gap-2">
            <p className="min-w-0 flex-1 basis-40 rounded-xl border border-border bg-background px-3 py-2 break-words">
              {word ? (isShown ? word : "••••••") : t("recoveryWordNotSet")}
            </p>
            {word ? (
              <button
                type="button"
                onClick={() => setIsShown(!isShown)}
                className={buttonClass}
              >
                {isShown ? t("hide") : t("show")}
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => {
                setIsEditing(true);
                setResult(null);
              }}
              className={buttonClass}
            >
              {word ? t("changeRecoveryWord") : t("addRecoveryWord")}
            </button>
          </div>
        </>
      )}
      {result === "saved" ? (
        <FieldStatus tone="success">{t("recoveryWordSaved")}</FieldStatus>
      ) : null}
      {result === "failed" ? (
        <FieldStatus tone="error">{t("recoveryWordFailed")}</FieldStatus>
      ) : null}
    </div>
  );
}
