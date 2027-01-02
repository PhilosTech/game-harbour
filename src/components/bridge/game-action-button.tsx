"use client";

import { BusyLabel } from "@/components/shared/busy-label";
import { actionButtonClass, dangerActionButtonClass } from "@/components/bridge/action-button-styles";
import { ActionIcon, type ActionIconName } from "@/components/bridge/action-icon";
import { useTranslations } from "next-intl";
import { useConfirm } from "@/hooks/use-confirm";
import { usePendingRouter } from "@/hooks/use-pending-router";
import { useState } from "react";

type GameActionButtonProps = {
  /** API path; the page is refreshed after success. */
  path: string;
  method: "POST" | "DELETE";
  label: string;
  icon: ActionIconName;
  confirmText?: string;
  isDanger?: boolean;
};

export function GameActionButton({ path, method, label, icon, confirmText, isDanger = false }: GameActionButtonProps) {
  const t = useTranslations("bridge");
  const router = usePendingRouter();
  const confirm = useConfirm();
  const [isSending, setIsLoading] = useState(false);
  const isLoading = isSending || router.isPending;
  const [error, setError] = useState<string | null>(null);

  const run = async () => {
    if (confirmText && !(await confirm({ text: confirmText, confirmLabel: label, isDanger }))) return;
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

  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        onClick={run}
        disabled={isLoading}
        className={isDanger ? dangerActionButtonClass : actionButtonClass}
      >
        <ActionIcon name={icon} />
        <BusyLabel isBusy={isLoading}>{label}</BusyLabel>
      </button>
      {error ? (
        <span className="max-w-xs text-xs text-red-400" role="alert">
          {error}
        </span>
      ) : null}
    </div>
  );
}
