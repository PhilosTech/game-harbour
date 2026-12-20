"use client";

import { StartGameConfirm } from "@/components/bridge/start-game-confirm";
import type { RunHostActions } from "@/ecosystems/living-chronicles/hooks/use-host-action-runner";
import type { PlayerSnapshot, SessionPhase } from "@/session-engine/room-events";
import { useTranslations } from "next-intl";
import { useState } from "react";

type SessionLifecycleControlsProps = {
  phase: SessionPhase;
  players: PlayerSnapshot[];
  run: RunHostActions;
};

export function SessionLifecycleControls({ phase, players, run }: SessionLifecycleControlsProps) {
  const t = useTranslations("session");
  const [showStartConfirm, setShowStartConfirm] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const playerCount = players.length;

  const onStart = async () => {
    setIsStarting(true);
    try {
      await run({ type: "session_started" });
      setShowStartConfirm(false);
    } finally {
      setIsStarting(false);
    }
  };

  return (
    <section className="space-y-2">
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => setShowStartConfirm(true)}
          disabled={phase !== "LOBBY" || playerCount === 0}
          className="min-h-11 rounded-xl bg-accent px-4 text-sm font-semibold text-background disabled:opacity-50"
        >
          {t("startSession")}
        </button>
        <button
          type="button"
          onClick={() => void run({ type: "session_ended" })}
          disabled={phase === "ENDED"}
          className="min-h-11 rounded-xl border border-border px-4 text-sm disabled:opacity-50"
        >
          {t("endSession")}
        </button>
      </div>
      {phase === "LOBBY" && playerCount === 0 ? <p className="text-sm text-muted">{t("needPlayersToStart")}</p> : null}
      <StartGameConfirm
        playerCount={playerCount}
        readyCount={players.filter((player) => player.character?.isReady).length}
        isOpen={showStartConfirm}
        isStarting={isStarting}
        onCancel={() => setShowStartConfirm(false)}
        onConfirm={onStart}
      />
    </section>
  );
}
