"use client";

import { BusyDots } from "@/components/shared/busy-dots";
import { NO_REPLY } from "@/lib/realtime-client";
import { RoomCodeCopy } from "@/components/bridge/room-code-copy";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import type { RoomState } from "@/session-engine/room-events";
import { useLocale, useTranslations } from "next-intl";

type SessionConsoleHeaderProps = {
  roomCode: string;
  roomState: RoomState | null;
  isConnected: boolean;
  connectionError: string | null;
  /** A host action is on its way to the server. */
  isBusy: boolean;
  actionError: string | null;
  onDismissActionError: () => void;
};

export function SessionConsoleHeader({
  roomCode,
  roomState,
  isConnected,
  connectionError,
  isBusy,
  actionError,
  onDismissActionError,
}: SessionConsoleHeaderProps) {
  const t = useTranslations("session");
  const tc = useTranslations("hostConsole");
  const locale = useLocale();

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-3 text-sm">
        {/* Before the start the code is part of the first step. */}
        {roomState?.phase === "LOBBY" ? null : <RoomCodeCopy roomCode={roomCode} label={t("roomCode")} />}
        <span
          className={`rounded-lg px-3 py-1 ${isConnected ? "bg-emerald-900/40 text-emerald-200" : "bg-red-900/40 text-red-200"}`}
        >
          {isConnected ? t("connected") : t("disconnected")}
        </span>
        {roomState ? (
          <span className="text-muted">
            {t(`phases.${roomState.phase}`)}
          </span>
        ) : null}
        {roomState ? (
          <span className="text-lg font-bold text-foreground">
            {pickLocalizedGameText(locale, roomState.gameTitleRu, roomState.gameTitleEn)}
          </span>
        ) : null}
        {isBusy ? <BusyDots className="busy-show text-lg text-accent" /> : null}
      </div>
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
