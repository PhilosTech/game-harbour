"use client";

import { BusyLabel } from "@/components/shared/busy-label";
import { useUnsaved } from "@/ecosystems/living-chronicles/hooks/use-unsaved";
import type { ReactNode } from "react";

type SaveButtonProps = {
  isSaving: boolean;
  /** Absent = the button submits its form. */
  onClick?: () => void;
  isDisabled?: boolean;
  className: string;
  children: ReactNode;
};

/** Save button of an editor block: blocked until the page shows the saved game. */
export function SaveButton({ isSaving, onClick, isDisabled = false, className, children }: SaveButtonProps) {
  const isBusy = useUnsaved().isRefreshing || isSaving;

  return (
    <button type={onClick ? "button" : "submit"} onClick={onClick} disabled={isBusy || isDisabled} className={className}>
      <BusyLabel isBusy={isBusy}>{children}</BusyLabel>
    </button>
  );
}
