"use client";

import { BusyLabel } from "@/components/shared/busy-label";
import { ModalDialog } from "@/components/shared/modal-dialog";
import { useTranslations } from "next-intl";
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

  return (
    <ModalDialog
      labelledBy="unsaved-title"
      onClose={() => {
        if (!isSaving) onStay();
      }}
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
    </ModalDialog>
  );
}
