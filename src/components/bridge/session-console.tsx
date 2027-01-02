"use client";

import { BusyScreen } from "@/components/shared/busy-screen";
import { SceneProgressTable } from "@/components/bridge/scene-progress-table";
import { SessionConsoleActive } from "@/components/bridge/session-console-active";
import { SessionConsoleHeader } from "@/components/bridge/session-console-header";
import { SessionLobbySteps } from "@/components/bridge/session-lobby-steps";
import { SessionPlayersList } from "@/components/bridge/session-players-list";
import { SessionLifecycleControls } from "@/components/bridge/session-lifecycle-controls";
import { SessionScenePanel } from "@/components/bridge/session-scene-panel";
import { HostNotes } from "@/ecosystems/living-chronicles/components/console/host-notes";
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
  const tc = useTranslations("hostConsole.tabs");
  const { roomState, isConnected, error, emitHostAction } = useRoomSocket({
    role: "host",
    sessionId,
    hostId,
  });
  const runner = useHostActionRunner(emitHostAction);

  const players = useMemo(() => roomState?.players ?? [], [roomState?.players]);
  const phase = roomState?.phase ?? "LOBBY";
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
      ? [{ id: "master", label: t("masterNotes"), content: <HostNotes notes={masterNotes} /> }]
      : []),
  ];

  const lifecycleControls = <SessionLifecycleControls phase={phase} players={players} run={runner.run} isBusy={runner.isBusy} />;

  return (
    <div className="space-y-4">
      <SessionConsoleHeader
        roomCode={roomCode}
        roomState={roomState}
        isConnected={isConnected}
        connectionError={error}
        isBusy={runner.isBusy}
        actionError={runner.error}
        onDismissActionError={runner.clearError}
      >
        {phase === "ACTIVE" ? lifecycleControls : null}
      </SessionConsoleHeader>

      {!roomState ? (
        error ? null : <BusyScreen>{t("connecting")}</BusyScreen>
      ) : phase === "ACTIVE" ? (
        <SessionConsoleActive
          room={roomState}
          scenes={scenes}
          run={runner.run}
          isBusy={runner.isBusy}
          bottomTabs={bottomTabs}
        />
      ) : (
        <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-4">
            {phase === "LOBBY" ? (
              <>
                <SessionLobbySteps
                  roomCode={roomCode}
                  playerCount={players.length}
                  readyCount={players.filter((player) => player.character?.isReady).length}
                >
                  {lifecycleControls}
                </SessionLobbySteps>
                <section className={panelClass}>
                  <h2 className="mb-3 font-semibold">
                    {t("players")}
                    {players.length > 0 ? <span className="ml-2 font-normal text-muted">{players.length}</span> : null}
                  </h2>
                  <SessionPlayersList players={players} />
                </section>
              </>
            ) : (
              <p className={panelClass}>{t("endedHint")}</p>
            )}
            {masterNotes ? (
              <section className={panelClass}>
                <h2 className="mb-3 font-semibold">{t("masterNotes")}</h2>
                <HostNotes notes={masterNotes} />
              </section>
            ) : null}
          </div>
          <SessionScenePanel scenes={scenes} phase={phase} activeScene={null} onHostAction={runner.run} isBusy={runner.isBusy} />
        </div>
      )}
    </div>
  );
}
