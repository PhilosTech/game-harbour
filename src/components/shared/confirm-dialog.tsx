"use client";

import { ModalDialog } from "@/components/shared/modal-dialog";
import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";

export type ConfirmQuestion = {
  /** The first line is the question; the lines after it explain the consequences. */
  text: string;
  /** Names the action itself, such as "Delete", not "OK". */
  confirmLabel: string;
  isDanger?: boolean;
};

type ConfirmDialogProps = ConfirmQuestion & {
  onAnswer: (isConfirmed: boolean) => void;
};

const buttonClass = "min-h-11 flex-1 rounded-xl px-4 py-2 text-sm";

export function ConfirmDialog({ text, confirmLabel, isDanger = false, onAnswer }: ConfirmDialogProps) {
  const t = useTranslations("common");
  const cancelButton = useRef<HTMLButtonElement>(null);
  const [title, ...details] = text.split("\n");

  // Enter must not confirm by accident.
  useEffect(() => cancelButton.current?.focus(), []);

  return (
    <ModalDialog
      role="alertdialog"
      labelledBy="confirm-title"
      describedBy={details.length > 0 ? "confirm-details" : undefined}
      onClose={() => onAnswer(false)}
    >
      <h2 id="confirm-title" className="text-lg font-semibold break-words">
        {title}
      </h2>
      {details.length > 0 ? (
        <p id="confirm-details" className="text-sm whitespace-pre-line text-muted">
          {details.join("\n")}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => onAnswer(true)}
          className={`${buttonClass} font-semibold ${
            isDanger
              ? "border border-red-500/70 bg-red-950 text-red-100 hover:bg-red-900"
              : "bg-accent text-background hover:bg-accent-hover"
          }`}
        >
          {confirmLabel}
        </button>
        <button
          ref={cancelButton}
          type="button"
          onClick={() => onAnswer(false)}
          className={`${buttonClass} border border-border hover:border-accent`}
        >
          {t("cancel")}
        </button>
      </div>
    </ModalDialog>
  );
}
