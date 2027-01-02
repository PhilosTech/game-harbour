"use client";

import { BusyLabel } from "@/components/shared/busy-label";
import { primaryActionButtonClass } from "@/components/bridge/action-button-styles";
import { ActionIcon } from "@/components/bridge/action-icon";
import { HintButton } from "@/components/shared/hint-button";
import { useLocale, useTranslations } from "next-intl";
import { usePendingRouter } from "@/hooks/use-pending-router";
import { useState } from "react";
import { isSectionId } from "@/ecosystems/living-chronicles/game-check/sections";
import { routes } from "@/lib/routes";

type StartSessionButtonProps = {
  gameId: string;
  sceneCount: number;
};

export function StartSessionButton({
  gameId,
  sceneCount,
}: StartSessionButtonProps) {
  const t = useTranslations("bridge");
  const ts = useTranslations("stages");
  const locale = useLocale();
  const router = usePendingRouter();
  const [isSending, setIsLoading] = useState(false);
  const isLoading = isSending || router.isPending;
  const [error, setError] = useState<string | null>(null);
  const isBlocked = sceneCount === 0;

  const onStart = async () => {
    if (isBlocked) {
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gameId }),
      });

      if (!response.ok) {
        const data = (await response.json()) as { code?: string; sections?: string[] };
        const places = (data.sections ?? []).filter(isSectionId).map((id) => ts(`titles.${id}`));
        const message = data.code ? t(`gameErrors.${data.code}`) : t("startSessionFailed");
        setError(places.length > 0 ? `${message} ${ts("fixPlaces", { places: places.join(", ") })}` : message);
        return;
      }

      const data = (await response.json()) as { id: string };
      router.push(routes.chronicles.session(locale, data.id));
    } catch {
      setError(t("startSessionFailed"));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <HintButton
        onClick={onStart}
        isBusy={isLoading}
        blockedHint={isBlocked ? t("noScenesHint") : null}
        className={primaryActionButtonClass}
      >
        <ActionIcon name="play" />
        <BusyLabel isBusy={isLoading}>{t("startSession")}</BusyLabel>
      </HintButton>
      {error ? (
        <p className="text-xs text-red-400" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
