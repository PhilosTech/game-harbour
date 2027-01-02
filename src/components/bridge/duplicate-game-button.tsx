"use client";

import { BusyLabel } from "@/components/shared/busy-label";
import { actionButtonClass } from "@/components/bridge/action-button-styles";
import { ActionIcon } from "@/components/bridge/action-icon";
import { useLocale, useTranslations } from "next-intl";
import { usePendingRouter } from "@/hooks/use-pending-router";
import { useState } from "react";
import { routes } from "@/lib/routes";

type DuplicateGameButtonProps = {
  gameId: string;
  redirectToEdit?: boolean;
};

export function DuplicateGameButton({
  gameId,
  redirectToEdit = true,
}: DuplicateGameButtonProps) {
  const t = useTranslations("bridge");
  const locale = useLocale();
  const router = usePendingRouter();
  const [isSending, setIsLoading] = useState(false);
  const isLoading = isSending || router.isPending;
  const [error, setError] = useState<string | null>(null);

  const onDuplicate = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/games/duplicate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gameId }),
      });

      if (!response.ok) {
        setError(t("duplicateGameFailed"));
        return;
      }

      const game = (await response.json()) as { id: string };

      if (redirectToEdit) {
        router.push(routes.chronicles.editGame(locale, game.id));
        return;
      }

      router.refresh();
    } catch {
      setError(t("duplicateGameFailed"));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        onClick={onDuplicate}
        disabled={isLoading}
        aria-label={t("duplicateGame")}
        className={actionButtonClass}
      >
        <ActionIcon name="copy" />
        <BusyLabel isBusy={isLoading}>{t("duplicateGame")}</BusyLabel>
      </button>
      {error ? (
        <span className="text-xs text-red-400" role="alert">
          {error}
        </span>
      ) : null}
    </div>
  );
}
