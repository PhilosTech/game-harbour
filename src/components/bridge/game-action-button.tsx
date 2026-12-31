"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";

type GameActionButtonProps = {
  /** API path; the page is refreshed after success. */
  path: string;
  method: "POST" | "DELETE";
  label: string;
  confirmText?: string;
  isDanger?: boolean;
};

export function GameActionButton({ path, method, label, confirmText, isDanger = false }: GameActionButtonProps) {
  const t = useTranslations("bridge");
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async () => {
    if (confirmText && !window.confirm(confirmText)) return;
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch(path, { method });
      if (!response.ok) {
        const { code } = (await response.json()) as { code?: string };
        setError(code && t.has(`gameErrors.${code}`) ? t(`gameErrors.${code}`) : t("gameActionFailed"));
        return;
      }
      router.refresh();
    } catch {
      setError(t("gameActionFailed"));
    } finally {
      setIsLoading(false);
    }
  };

  const tone = isDanger ? "border-red-900/50 text-red-300 hover:border-red-500" : "border-border hover:border-accent";
  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        onClick={run}
        disabled={isLoading}
        className={`min-h-11 rounded-xl border px-4 text-sm disabled:opacity-60 ${tone}`}
      >
        {isLoading ? "..." : label}
      </button>
      {error ? (
        <span className="max-w-xs text-xs text-red-400" role="alert">
          {error}
        </span>
      ) : null}
    </div>
  );
}
