import type { SessionSceneIllustrationData } from "@/types/session-scene";

type IllustrationToggleRowProps = {
  illustration: SessionSceneIllustrationData;
  isVisible: boolean;
  isBusy: boolean;
  showLabel: string;
  hideLabel: string;
  illustrationLabel: string;
  emptyLabel: string;
  onToggle: (visible: boolean) => void;
};

export function IllustrationToggleRow({
  illustration,
  isVisible,
  isBusy,
  showLabel,
  hideLabel,
  illustrationLabel,
  emptyLabel,
  onToggle,
}: IllustrationToggleRowProps) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border px-3 py-2 text-sm">
      <div className="flex min-w-0 flex-1 basis-48 items-center gap-3">
        {illustration.imageUrl ? (
          <img src={illustration.imageUrl} alt="" className="h-12 w-12 shrink-0 rounded-md object-cover" />
        ) : (
          <span aria-hidden className="h-12 w-12 shrink-0 rounded-md border border-dashed border-border" />
        )}
        <span className="min-w-0">
          <span className="block font-medium text-foreground">{illustrationLabel}</span>
          {illustration.imageUrl ? null : <span className="block text-muted">{emptyLabel}</span>}
        </span>
      </div>
      <button
        type="button"
        disabled={isBusy || !illustration.imageUrl}
        onClick={() => onToggle(!isVisible)}
        className="min-h-11 shrink-0 rounded-xl border border-border px-3 hover:border-accent disabled:opacity-50"
      >
        {isVisible ? hideLabel : showLabel}
      </button>
    </li>
  );
}
