const base =
  "inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-3 text-center text-sm disabled:opacity-60";

export const actionButtonClass = `${base} border border-border hover:border-accent`;
export const dangerActionButtonClass = `${base} border border-red-900/50 text-red-300 hover:border-red-500`;
export const primaryActionButtonClass = `${base} bg-accent font-semibold text-background hover:bg-accent-hover`;

/** The first (main) button fills the row, the rest go in pairs; one column on narrow phones. */
export const actionGridClass =
  "mt-4 grid items-start gap-2 border-t border-border pt-4 min-[400px]:grid-cols-2 min-[400px]:[&>*:first-child]:col-span-2";
