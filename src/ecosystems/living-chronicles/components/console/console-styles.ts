export const panelClass = "space-y-3 rounded-2xl border border-border bg-card p-4";
export const panelTitleClass = "font-semibold";
export const buttonClass =
  "min-h-11 rounded-xl border border-border px-3 text-sm hover:border-accent focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-50";
export const primaryButtonClass =
  "min-h-11 rounded-xl bg-accent px-4 text-sm font-semibold text-background hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-foreground disabled:opacity-50";
/** 16px only for touch, where a smaller size makes iOS zoom in. */
export const selectClass =
  "min-h-11 w-full rounded-xl border border-border bg-background px-3 text-sm scheme-dark outline-none focus:border-accent pointer-fine:text-sm!";
export const checkboxRowClass = "flex min-h-11 cursor-pointer items-center gap-3 text-sm";
export const checkboxClass = "h-5 w-5 shrink-0 accent-[var(--accent)] scheme-dark";
/** The line that opens a small block of extra controls inside a card. */
export const summaryClass =
  "flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg text-sm text-muted hover:text-accent focus-visible:outline-2 focus-visible:outline-accent";
export const badgeClass = "rounded-md px-1.5 py-0.5 text-xs";
export const limitBadgeClass = `${badgeClass} bg-amber-900/50 text-amber-200`;
