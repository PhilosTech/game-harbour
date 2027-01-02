"use client";

import { RoomCodeCopy } from "@/components/bridge/room-code-copy";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

type SessionLobbyStepsProps = {
  roomCode: string;
  playerCount: number;
  readyCount: number;
  /** Start and close buttons. */
  children: ReactNode;
};

/** What the host does between opening the room and starting the game. */
export function SessionLobbySteps({ roomCode, playerCount, readyCount, children }: SessionLobbyStepsProps) {
  const t = useTranslations("session.lobby");
  const hasPlayers = playerCount > 0;
  const steps = [
    { text: t("stepCode"), extra: <RoomCodeCopy roomCode={roomCode} />, isDone: hasPlayers },
    { text: t("stepHeroes"), isDone: hasPlayers && readyCount === playerCount },
    { text: t("stepStart"), isDone: false },
  ];

  return (
    <section className="space-y-3 rounded-2xl border border-accent/40 bg-card p-5">
      <h2 className="font-display text-xl leading-tight">{t("title")}</h2>
      <ol className="space-y-3">
        {steps.map(({ text, extra, isDone }, index) => (
          <li key={index} className="flex items-start gap-3 text-base leading-relaxed">
            <span
              aria-hidden="true"
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs ${
                isDone ? "bg-accent text-background" : "border border-accent/50 text-accent"
              }`}
            >
              {isDone ? "\u2713" : index + 1}
            </span>
            <div className="min-w-0 space-y-2">
              <p className={isDone ? "text-muted" : ""}>{text}</p>
              {extra}
            </div>
          </li>
        ))}
      </ol>
      {children}
    </section>
  );
}
