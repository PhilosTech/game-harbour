"use client";

import { useEffect, useRef, type ReactNode } from "react";

type ModalDialogProps = {
  /** Id of the heading inside. */
  labelledBy: string;
  describedBy?: string;
  role?: "dialog" | "alertdialog";
  /** Runs on Escape and on a click beside the dialog. */
  onClose: () => void;
  children: ReactNode;
};

/**
 * Mount it to open. A native modal keeps the focus inside and is drawn above the page:
 * a "fixed" overlay gets trapped inside any parent with backdrop-blur, such as the header.
 */
export function ModalDialog({ labelledBy, describedBy, role = "dialog", onClose, children }: ModalDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => dialog.current?.showModal(), []);

  return (
    <dialog
      ref={dialog}
      role={role}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-border bg-card text-foreground shadow-xl backdrop:bg-black/60"
    >
      <div className="space-y-4 p-5">{children}</div>
    </dialog>
  );
}
