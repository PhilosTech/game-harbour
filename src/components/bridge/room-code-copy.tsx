"use client";

import { useTranslations } from "next-intl";
import { useCallback, useState } from "react";

type RoomCodeCopyProps = {
  roomCode: string;
  label?: string;
};

export function RoomCodeCopy({ roomCode, label }: RoomCodeCopyProps) {
  const t = useTranslations("session");
  const [copied, setCopied] = useState(false);

  const copyCode = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(roomCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }, [roomCode]);

  return (
    <span className="inline-flex flex-wrap items-center gap-2 text-sm">
      {label ? <span className="text-muted">{label}:</span> : null}
      <button
        type="button"
        onClick={copyCode}
        className="inline-flex min-h-11 items-center gap-3 rounded-lg border border-border px-3 hover:border-accent focus-visible:outline-2 focus-visible:outline-accent"
      >
        <span className="font-mono text-base font-bold tracking-widest">{roomCode}</span>
        <span className="text-xs text-muted" aria-live="polite">
          {copied ? t("roomCodeCopied") : t("copyRoomCode")}
        </span>
      </button>
    </span>
  );
}
