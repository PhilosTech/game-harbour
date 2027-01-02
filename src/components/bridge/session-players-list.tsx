"use client";

import { WaitingText } from "@/components/shared/waiting-text";
import { HostPlayerCard } from "@/components/bridge/host-player-card";
import type { HostPlayerNotesState } from "@/hooks/use-host-player-notes";
import type { PlayerSnapshot } from "@/session-engine/room-events";
import type { SessionSceneData } from "@/types/session-scene";
import { useTranslations } from "next-intl";

type SessionPlayersListProps = {
  players: PlayerSnapshot[];
  /** Pass scenes and notes to show the per-scene notes grid (active game only). */
  scenes?: SessionSceneData[];
  notesByPlayer?: HostPlayerNotesState;
  onNotesCellChange?: (playerId: string, rowIndex: number, sceneIndex: number, value: string) => void;
};

export function SessionPlayersList({ players, scenes, notesByPlayer, onNotesCellChange }: SessionPlayersListProps) {
  const t = useTranslations("session");

  return (
    <ul className="space-y-2 text-sm">
      {players.map((player) => (
        <HostPlayerCard
          key={player.id}
          player={player}
          scenes={scenes}
          notes={notesByPlayer?.[player.id]}
          onNotesCellChange={
            onNotesCellChange
              ? (rowIndex, sceneIndex, value) => onNotesCellChange(player.id, rowIndex, sceneIndex, value)
              : undefined
          }
        />
      ))}
      {players.length === 0 ? <li className="text-muted"><WaitingText>{t("waitingPlayers")}</WaitingText></li> : null}
    </ul>
  );
}
