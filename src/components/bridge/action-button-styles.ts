const base =
  "inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-3 text-center text-sm disabled:opacity-60";

export const actionButtonClass = `${base} border border-border hover:border-accent`;
export const dangerActionButtonClass = `${base} border border-red-900/50 text-red-300 hover:border-red-500`;
export const primaryActionButtonClass = `${base} bg-accent font-semibold text-background hover:bg-accent-hover`;

/** Equal cells; the first (main) button is wider on small screens to fill the row. */
export const actionGridClass =
  "mt-4 grid grid-cols-1 items-start gap-2 border-t border-border pt-4 min-[400px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 min-[400px]:[&>*:first-child]:col-span-2 lg:[&>*:first-child]:col-span-1";
