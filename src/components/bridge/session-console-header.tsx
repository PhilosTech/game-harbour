"use client";

import { BusyDots } from "@/components/shared/busy-dots";
import { NO_REPLY } from "@/lib/realtime-client";
import { RoomCodeCopy } from "@/components/bridge/room-code-copy";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import type { RoomState } from "@/session-engine/room-events";
import { useLocale, useTranslations } from "next-intl";
import type { ReactNode } from "react";

type SessionConsoleHeaderProps = {
  roomCode: string;
  roomState: RoomState | null;
  isConnected: boolean;
  connectionError: string | null;
  /** A host action is on its way to the server. */
  isBusy: boolean;
  actionError: string | null;
  onDismissActionError: () => void;
  /** The button that ends a running game. */
  children?: ReactNode;
};

export function SessionConsoleHeader({
  roomCode,
  roomState,
  isConnected,
  connectionError,
  isBusy,
  actionError,
  onDismissActionError,
  children,
}: SessionConsoleHeaderProps) {
  const t = useTranslations("session");
  const tc = useTranslations("hostConsole");
  const locale = useLocale();
  const title = roomState ? pickLocalizedGameText(locale, roomState.gameTitleRu, roomState.gameTitleEn) : "";

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="min-w-0 space-y-1">
          <p className="text-sm font-medium text-accent">Master Bridge</p>
          <h1 className="font-display text-3xl leading-tight">{title || t("consoleTitle")}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          {isBusy ? <BusyDots className="busy-show text-lg text-accent" /> : null}
          <span
            className={`rounded-lg px-3 py-1 ${isConnected ? "bg-emerald-900/40 text-emerald-200" : "bg-red-900/40 text-red-200"}`}
          >
            {isConnected ? t("connected") : t("disconnected")}
          </span>
          {children}
        </div>
      </div>
      {roomState ? (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          <span className="text-muted">{t(`phases.${roomState.phase}`)}</span>
          {/* Before the start the code is part of the first step; later it lets a player come back. */}
          {roomState.phase === "ACTIVE" ? <RoomCodeCopy roomCode={roomCode} label={t("roomCode")} /> : null}
        </div>
      ) : null}
      {connectionError ? (
        <p className="text-sm text-red-400" role="alert">
          {connectionError}
        </p>
      ) : null}
      {actionError ? (
        <div
          role="alert"
          className="fixed inset-x-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-md items-center gap-3 rounded-xl border border-red-500/60 bg-red-950/95 p-3 text-sm text-red-100 shadow-lg"
        >
          <p className="min-w-0 flex-1">{actionError === NO_REPLY ? tc("noReply") : tc("actionFailed", { reason: actionError })}</p>
          <button
            type="button"
            onClick={onDismissActionError}
            className="min-h-11 rounded-lg border border-red-300/50 px-3"
          >
            {tc("dismiss")}
          </button>
        </div>
      ) : null}
    </div>
  );
}
