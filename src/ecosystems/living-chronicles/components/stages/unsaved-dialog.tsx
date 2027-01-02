"use client";

import { BusyLabel } from "@/components/shared/busy-label";
import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { buttonClass, primaryButtonClass } from "../generation/styles";

type UnsavedDialogProps = {
  canSave: boolean;
  isSaving: boolean;
  onSave: () => void;
  onDiscard: () => void;
  onStay: () => void;
};

export function UnsavedDialog({ canSave, isSaving, onSave, onDiscard, onStay }: UnsavedDialogProps) {
  const t = useTranslations("stages.unsaved");
  const dialog = useRef<HTMLDialogElement>(null);

  // A native modal keeps the focus inside and closes on Escape.
  useEffect(() => dialog.current?.showModal(), []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="unsaved-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!isSaving) onStay();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md space-y-4 rounded-2xl border border-border bg-card p-5 text-foreground backdrop:bg-black/60"
    >
      <h2 id="unsaved-title" className="text-lg font-semibold">
        {t("title")}
      </h2>
      <p className="text-sm text-muted">{t(canSave ? "hint" : "hintInvalid")}</p>
      <div className="flex flex-col gap-2">
        <button type="button" onClick={onSave} disabled={!canSave || isSaving} className={primaryButtonClass}>
          <BusyLabel isBusy={isSaving}>{t("save")}</BusyLabel>
        </button>
        <button type="button" onClick={onDiscard} disabled={isSaving} className={buttonClass}>
          {t("discard")}
        </button>
        <button type="button" onClick={onStay} disabled={isSaving} className={buttonClass}>
          {t("stay")}
        </button>
      </div>
    </dialog>
  );
}
