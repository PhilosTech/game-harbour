import type { ReactNode } from "react";

type GameSectionProps = {
  title: string;
  hint: string;
  /** Shown instead of the grid when there are no games. */
  emptyText: string | null;
  children: ReactNode;
  footer?: ReactNode;
};

export function GameSection({
  title,
  hint,
  emptyText,
  children,
  footer,
}: GameSectionProps) {
  return (
    <section className="space-y-5">
      <div className="max-w-2xl space-y-1">
        <h2 className="font-display text-3xl leading-tight">{title}</h2>
        <p className="text-sm text-muted">{hint}</p>
      </div>
      {emptyText ? (
        <p className="rounded-2xl border border-dashed border-muted/40 bg-card/50 p-5 text-sm text-muted">
          {emptyText}
        </p>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">{children}</ul>
      )}
      {footer}
    </section>
  );
}
