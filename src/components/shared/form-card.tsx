import { BusyLabel } from "@/components/shared/busy-label";
import type { FormEventHandler, ReactNode } from "react";

export const submitButtonClass =
  "inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-accent px-4 text-sm font-semibold text-background hover:bg-accent-hover disabled:opacity-60";

export const entryCardClass =
  "space-y-4 rounded-2xl border border-border bg-card p-5 shadow-xl shadow-black/20";

type FormCardProps = {
  onSubmit: FormEventHandler<HTMLFormElement>;
  submitLabel: string;
  isBusy: boolean;
  error: string | null;
  children: ReactNode;
  footer?: ReactNode;
};

/** Form of an entry page: fields, one error line and one main button. */
export function FormCard({
  onSubmit,
  submitLabel,
  isBusy,
  error,
  children,
  footer,
}: FormCardProps) {
  return (
    <form onSubmit={onSubmit} className={entryCardClass}>
      {children}
      {error ? (
        <p className="text-sm text-red-400" role="alert">
          {error}
        </p>
      ) : null}
      <button type="submit" disabled={isBusy} className={submitButtonClass}>
        <BusyLabel isBusy={isBusy}>{submitLabel}</BusyLabel>
      </button>
      {footer}
    </form>
  );
}
