"use client";

import { StartGameConfirm } from "@/components/bridge/start-game-confirm";
import { HintButton } from "@/components/shared/hint-button";
import type { RunHostActions } from "@/ecosystems/living-chronicles/hooks/use-host-action-runner";
import { useConfirm } from "@/hooks/use-confirm";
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
  const confirm = useConfirm();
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

  const endLabel = phase === "LOBBY" ? t("closeRoom") : t("endSession");

  const onEnd = async () => {
    const text = phase === "LOBBY" ? t("closeRoomConfirm") : t("endSessionConfirm");
    if (await confirm({ text, confirmLabel: endLabel, isDanger: true })) await run({ type: "session_ended" });
  };

  return (
    <section>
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
          {endLabel}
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
