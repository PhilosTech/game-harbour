"use client";

import { useTranslations } from "next-intl";
import { removeButtonClass } from "./editor-styles";

type RowHeaderProps = {
  title: string;
  onRemove: () => void;
  onMove?: (offset: -1 | 1) => void;
};

export function RowHeader({ title, onRemove, onMove }: RowHeaderProps) {
  const t = useTranslations("gameEditor");
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-xs font-medium text-muted">{title}</span>
      <div className="flex items-center gap-1">
        {onMove ? (
          <>
            <button type="button" onClick={() => onMove(-1)} aria-label={t("moveUp")} className="min-h-11 min-w-11 text-muted hover:text-foreground">
              ↑
            </button>
            <button type="button" onClick={() => onMove(1)} aria-label={t("moveDown")} className="min-h-11 min-w-11 text-muted hover:text-foreground">
              ↓
            </button>
          </>
        ) : null}
        <button type="button" onClick={onRemove} className={removeButtonClass}>
          {t("remove")}
        </button>
      </div>
    </div>
  );
}
