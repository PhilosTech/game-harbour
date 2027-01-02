"use client";

import { useTranslations } from "next-intl";

type SessionLobbyStepsProps = {
  roomCode: string;
  playerCount: number;
  readyCount: number;
};

/** What the host does between opening the room and starting the game. */
export function SessionLobbySteps({ roomCode, playerCount, readyCount }: SessionLobbyStepsProps) {
  const t = useTranslations("session.lobby");
  const hasPlayers = playerCount > 0;
  const steps = [
    { text: t("stepCode", { code: roomCode }), isDone: hasPlayers },
    { text: t("stepHeroes", { ready: readyCount, count: playerCount }), isDone: hasPlayers && readyCount === playerCount },
    { text: t("stepStart"), isDone: false },
  ];

  return (
    <section className="space-y-3 rounded-2xl border border-accent/40 bg-card p-5">
      <div className="space-y-1">
        <h2 className="font-display text-xl leading-tight">{t("title")}</h2>
        <p className="text-sm text-muted">{t("hint")}</p>
      </div>
      <ol className="space-y-2">
        {steps.map(({ text, isDone }, index) => (
          <li key={index} className="flex items-start gap-3 text-sm">
            <span
              aria-hidden="true"
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs ${
                isDone ? "bg-accent text-background" : "border border-accent/50 text-accent"
              }`}
            >
              {isDone ? "\u2713" : index + 1}
            </span>
            <span className={`pt-0.5 ${isDone ? "text-muted" : ""}`}>{text}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
