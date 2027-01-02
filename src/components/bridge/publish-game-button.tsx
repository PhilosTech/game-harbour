"use client";

import { BusyLabel } from "@/components/shared/busy-label";
import { actionButtonClass } from "@/components/bridge/action-button-styles";
import { ActionIcon } from "@/components/bridge/action-icon";
import { HintButton } from "@/components/shared/hint-button";
import { useTranslations } from "next-intl";
import { useConfirm } from "@/hooks/use-confirm";
import { usePendingRouter } from "@/hooks/use-pending-router";
import { useState } from "react";

type PublishGameButtonProps = {
  gameId: string;
  sceneCount: number;
};

export function PublishGameButton({
  gameId,
  sceneCount,
}: PublishGameButtonProps) {
  const t = useTranslations("bridge");
  const router = usePendingRouter();
  const confirm = useConfirm();
  const [isSending, setIsLoading] = useState(false);
  const isLoading = isSending || router.isPending;
  const [error, setError] = useState<string | null>(null);
  const isBlocked = sceneCount === 0;

  const onPublish = async () => {
    if (isBlocked || !(await confirm({ text: t("publishConfirm"), confirmLabel: t("makePublic") }))) {
      return;
    }
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/games/${gameId}/publish`, {
        method: "POST",
      });

      if (!response.ok) {
        const data = (await response.json()) as {
          error?: string;
          code?: string;
        };
        setError(
          data.code
            ? t(`gameErrors.${data.code}`)
            : (data.error ?? t("publishFailed")),
        );
        return;
      }

      router.refresh();
    } catch {
      setError(t("publishFailed"));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <HintButton
        onClick={onPublish}
        isBusy={isLoading}
        blockedHint={isBlocked ? t("noScenesPublishHint") : null}
        className={actionButtonClass}
      >
        <ActionIcon name="publish" />
        <BusyLabel isBusy={isLoading}>{t("makePublic")}</BusyLabel>
      </HintButton>
      {error ? (
        <p className="text-xs text-red-400" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
