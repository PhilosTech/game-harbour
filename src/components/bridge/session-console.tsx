"use client";

import { SceneProgressTable } from "@/components/bridge/scene-progress-table";
import { SessionConsoleActive } from "@/components/bridge/session-console-active";
import { SessionConsoleHeader } from "@/components/bridge/session-console-header";
import { SessionPlayersList } from "@/components/bridge/session-players-list";
import { SessionLifecycleControls } from "@/components/bridge/session-lifecycle-controls";
import { SessionScenePanel } from "@/components/bridge/session-scene-panel";
import { DiceRollButton } from "@/components/shared/dice-roll-button";
import { DiceRollOverlay } from "@/components/shared/dice-roll-overlay";
import { JournalPanel } from "@/ecosystems/living-chronicles/components/console/journal-panel";
import { useHostActionRunner } from "@/ecosystems/living-chronicles/hooks/use-host-action-runner";
import { useHostPlayerNotes, type HostPlayerNotesState } from "@/hooks/use-host-player-notes";
import { useRoomSocket } from "@/hooks/use-room-socket";
import type { SessionSceneData } from "@/types/session-scene";
import { useTranslations } from "next-intl";
import { useCallback, useMemo } from "react";

type SessionConsoleProps = {
  sessionId: string;
  hostId: string;
  roomCode: string;
  scenes: SessionSceneData[];
  masterNotes: string;
};

const panelClass = "rounded-2xl border border-border bg-card p-5";

export function SessionConsole({ sessionId, hostId, roomCode, scenes, masterNotes }: SessionConsoleProps) {
  const t = useTranslations("session");
  const td = useTranslations("dice");
  const tc = useTranslations("hostConsole.tabs");
  const { roomState, isConnected, error, emitHostAction, submitDiceRoll, dismissDiceRoll } = useRoomSocket({
    role: "host",
    sessionId,
    hostId,
  });
  const runner = useHostActionRunner(emitHostAction);

  const players = useMemo(() => roomState?.players ?? [], [roomState?.players]);
  const phase = roomState?.phase ?? "LOBBY";
  const activeDiceRoll = roomState?.activeDiceRoll ?? null;
  const playerIds = useMemo(() => players.map((player) => player.id), [players]);
  const saveNotes = useCallback(
    (notes: HostPlayerNotesState) => emitHostAction({ type: "host_notes_updated", notes }),
    [emitHostAction],
  );
  const { notesByPlayer, setCell } = useHostPlayerNotes({
    savedNotes: roomState?.hostNotes,
    playerIds,
    sceneCount: scenes.length,
    saveNotes,
  });
  const hasScenes = scenes.length > 0;

  const freeDice = (
    <details className={panelClass}>
      <summary className="flex min-h-11 cursor-pointer items-center font-semibold">{td("rollDice")}</summary>
      <p className="mb-3 text-sm text-muted">{td("rollDiceHostHint")}</p>
      <DiceRollButton
        variant="panel"
        disabled={!isConnected || Boolean(activeDiceRoll)}
        onRoll={(sides, count) => {
          void submitDiceRoll(sides, count);
        }}
      />
    </details>
  );

  const bottomTabs = [
    { id: "journal", label: tc("journal"), content: <JournalPanel /> },
    {
      id: "players",
      label: tc("players"),
      content: (
        <SessionPlayersList
          players={players}
          scenes={hasScenes ? scenes : undefined}
          notesByPlayer={hasScenes ? notesByPlayer : undefined}
          onNotesCellChange={hasScenes ? setCell : undefined}
        />
      ),
    },
    {
      id: "progress",
      label: tc("progress"),
      content: (
        <SceneProgressTable
          scenes={scenes}
          activeScene={roomState?.activeScene ?? null}
          completedSceneKeys={roomState?.completedSceneKeys ?? []}
        />
      ),
    },
    ...(masterNotes
      ? [{ id: "master", label: t("masterNotes"), content: <p className="whitespace-pre-wrap text-sm text-muted">{masterNotes}</p> }]
      : []),
  ];

  const lifecycleControls = <SessionLifecycleControls phase={phase} players={players} run={runner.run} />;

  return (
    <div className="space-y-4">
      <SessionConsoleHeader
        roomCode={roomCode}
        roomState={roomState}
        isConnected={isConnected}
        connectionError={error}
        actionError={runner.error}
        onDismissActionError={runner.clearError}
      />

      {roomState && phase === "ACTIVE" ? (
        <>
          <SessionConsoleActive
            room={roomState}
            scenes={scenes}
            run={runner.run}
            isBusy={runner.isBusy}
            onHostAction={emitHostAction}
            freeDice={freeDice}
            bottomTabs={bottomTabs}
          />
          {lifecycleControls}
        </>
      ) : (
        <div className="grid items-start gap-4 md:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-4">
            <section className={panelClass}>
              <h2 className="mb-3 font-semibold">{t("players")}</h2>
              <SessionPlayersList players={players} />
            </section>
            {lifecycleControls}
            {masterNotes ? (
              <section className={panelClass}>
                <h2 className="mb-2 text-sm font-semibold text-accent">{t("masterNotes")}</h2>
                <p className="whitespace-pre-wrap text-sm text-muted">{masterNotes}</p>
              </section>
            ) : null}
          </div>
          <SessionScenePanel scenes={scenes} phase={phase} activeScene={null} onHostAction={emitHostAction} />
        </div>
      )}

      <DiceRollOverlay
        activeRoll={activeDiceRoll}
        isHost
        onDismiss={() => {
          void dismissDiceRoll();
        }}
      />
    </div>
  );
}
