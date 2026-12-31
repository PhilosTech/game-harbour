import { useId, type ReactNode } from "react";

type HintButtonProps = {
  /** Why the button cannot be used now; null = the button works. */
  blockedHint: string | null;
  isBusy?: boolean;
  className: string;
  onClick: () => void;
  children: ReactNode;
};

/** A blocked button stays focusable, so the reason shows on hover, focus and tap. */
export function HintButton({ blockedHint, isBusy = false, className, onClick, children }: HintButtonProps) {
  const hintId = useId();

  return (
    <div className="group relative">
      <button
        type="button"
        onClick={blockedHint ? undefined : onClick}
        disabled={isBusy}
        aria-disabled={blockedHint ? true : undefined}
        aria-describedby={blockedHint ? hintId : undefined}
        className={`${className} ${blockedHint ? "cursor-not-allowed opacity-50" : ""}`}
      >
        {children}
      </button>
      {blockedHint ? (
        <span
          id={hintId}
          role="tooltip"
          className="pointer-events-none invisible absolute bottom-full left-0 z-20 mb-2 w-max max-w-56 rounded-lg border border-border bg-background px-3 py-2 text-left text-xs text-foreground shadow-lg group-focus-within:visible group-hover:visible"
        >
          {blockedHint}
        </span>
      ) : null}
    </div>
  );
}
