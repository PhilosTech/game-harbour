"use client";

import { useTranslations } from "next-intl";

type PlayerStageHeaderProps = {
  displayName: string;
  heroLabel?: string;
  gameTitle?: string;
  isConnected: boolean;
  isOnImage: boolean;
};

export function PlayerStageHeader({
  displayName,
  heroLabel,
  gameTitle,
  isConnected,
  isOnImage,
}: PlayerStageHeaderProps) {
  const t = useTranslations("session");

  return (
    <>
      <header className="relative z-20 flex shrink-0 items-center justify-between gap-2 px-4 pb-2 pt-[max(1.375rem,calc(env(safe-area-inset-top)+0.625rem))]">
        <div
          className={`rounded-xl border px-3 py-1.5 ${isOnImage ? "border-white/20 bg-black/40 backdrop-blur-sm" : "border-border bg-card"}`}
        >
          <p className="text-sm leading-tight">
            <span
              className={`font-bold drop-shadow ${isOnImage ? "text-white" : "text-accent"}`}
            >
              {heroLabel ?? displayName}
            </span>
            {heroLabel ? (
              <span
                className={`ml-1.5 text-xs drop-shadow ${isOnImage ? "text-white/60" : "text-muted"}`}
              >
                · {displayName}
              </span>
            ) : null}
          </p>
        </div>

        <span
          className={`rounded-lg px-3 py-1 text-sm ${
            isConnected
              ? "bg-emerald-900/60 text-emerald-100"
              : "bg-red-900/60 text-red-100"
          }`}
        >
          {isConnected ? t("connected") : t("disconnected")}
        </span>
      </header>

      {gameTitle ? (
        <p
          className={`relative z-20 shrink-0 px-4 pb-1 text-center text-base font-semibold drop-shadow ${isOnImage ? "text-white/80" : "text-foreground"}`}
        >
          {gameTitle}
        </p>
      ) : null}
    </>
  );
}
