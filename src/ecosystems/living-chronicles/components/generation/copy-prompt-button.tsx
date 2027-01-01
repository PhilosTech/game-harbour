"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { textareaClass } from "../editor/editor-styles";
import { buttonClass, primaryButtonClass } from "./styles";

type CopyPromptButtonProps = {
  label: string;
  build: () => string;
  onCopy?: () => void;
  isPrimary?: boolean;
  isDisabled?: boolean;
  /** Shown while the button is disabled. */
  disabledHint?: string;
};

/** Copies the prompt; if the clipboard is unavailable the text is shown for manual copying. */
export function CopyPromptButton({
  label,
  build,
  onCopy,
  isPrimary = false,
  isDisabled = false,
  disabledHint = "",
}: CopyPromptButtonProps) {
  const t = useTranslations("generation");
  const [isCopied, setIsCopied] = useState(false);
  const [fallback, setFallback] = useState("");

  const copy = async () => {
    const prompt = build();
    try {
      await navigator.clipboard.writeText(prompt);
      setIsCopied(true);
      setFallback("");
    } catch {
      setIsCopied(false);
      setFallback(prompt);
    }
    onCopy?.();
  };

  return (
    <div className="space-y-2">
      <button type="button" onClick={copy} disabled={isDisabled} className={isPrimary ? primaryButtonClass : buttonClass}>
        {label}
      </button>
      <p className="text-xs text-emerald-300" role="status">
        {isCopied && !isDisabled ? t("copied") : ""}
      </p>
      {isDisabled && disabledHint ? <p className="text-sm text-muted">{disabledHint}</p> : null}
      {fallback ? (
        <textarea readOnly value={fallback} rows={10} aria-label={label} className={`${textareaClass} font-mono`} />
      ) : null}
    </div>
  );
}
