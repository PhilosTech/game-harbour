"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

type CopyButtonProps = {
  text: string;
  label?: string;
};

export function CopyButton({ text, label }: CopyButtonProps) {
  const t = useTranslations("admin");
  const [result, setResult] = useState<"copied" | "copyFailed" | null>(null);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setResult("copied");
    } catch {
      setResult("copyFailed");
    }
    window.setTimeout(() => setResult(null), 2000);
  };

  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl border border-border px-3 text-sm hover:border-accent"
    >
      <span aria-live="polite">{result ? t(result) : (label ?? t("copy"))}</span>
    </button>
  );
}
