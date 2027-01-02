"use client";

import { StartGameConfirm } from "@/components/bridge/start-game-confirm";
import { HintButton } from "@/components/shared/hint-button";
import type { RunHostActions } from "@/ecosystems/living-chronicles/hooks/use-host-action-runner";
import type { PlayerSnapshot, SessionPhase } from "@/session-engine/room-events";
import { useTranslations } from "next-intl";
import { useState } from "react";

type SessionLifecycleControlsProps = {
  phase: SessionPhase;
  players: PlayerSnapshot[];
  run: RunHostActions;
  isBusy: boolean;
};

export function SessionLifecycleControls({ phase, players, run, isBusy }: SessionLifecycleControlsProps) {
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

  const onEnd = () => {
    const question = phase === "LOBBY" ? t("closeRoomConfirm") : t("endSessionConfirm");
    if (window.confirm(question)) void run({ type: "session_ended" });
  };

  return (
    <section className="space-y-2">
      <div className="flex flex-wrap gap-3">
        {phase === "LOBBY" ? (
          <HintButton
            onClick={() => setShowStartConfirm(true)}
            isBusy={isBusy}
            blockedHint={playerCount === 0 ? t("needPlayersToStart") : null}
            className="min-h-11 rounded-xl bg-accent px-4 text-sm font-semibold text-background"
          >
            {t("startSession")}
          </HintButton>
        ) : null}
        <button
          type="button"
          onClick={onEnd}
          disabled={isBusy}
          className="min-h-11 rounded-xl border border-border px-4 text-sm hover:border-accent disabled:opacity-60"
        >
          {phase === "LOBBY" ? t("closeRoom") : t("endSession")}
        </button>
      </div>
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
