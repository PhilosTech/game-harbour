"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { HostNotesState } from "@/ecosystems/living-chronicles/game-state";

export const PLAYER_NOTES_DATA_ROW_COUNT = 2;

export type PlayerNotesGrid = string[][];

export type HostPlayerNotesState = HostNotesState;

const EMPTY_NOTES: HostPlayerNotesState = {};

export function createEmptyPlayerNotesGrid(
  sceneCount: number,
): PlayerNotesGrid {
  return Array.from({ length: PLAYER_NOTES_DATA_ROW_COUNT }, () =>
    Array.from({ length: sceneCount }, () => ""),
  );
}

export function normalizePlayerNotesGrid(
  grid: PlayerNotesGrid | undefined,
  sceneCount: number,
): PlayerNotesGrid {
  return Array.from({ length: PLAYER_NOTES_DATA_ROW_COUNT }, (_, rowIndex) => {
    const row = grid?.[rowIndex] ?? [];
    return Array.from(
      { length: sceneCount },
      (_, colIndex) => row[colIndex] ?? "",
    );
  });
}

/** One host_notes_updated snapshot per pause in typing. */
const NOTES_SAVE_DELAY_MS = 800;

type UseHostPlayerNotesOptions = {
  /** Last snapshot from room state (host_notes_updated events). */
  savedNotes: HostPlayerNotesState | undefined;
  playerIds: string[];
  sceneCount: number;
  saveNotes: (notes: HostPlayerNotesState) => Promise<{ ok: boolean }>;
};

export function useHostPlayerNotes({
  savedNotes,
  playerIds,
  sceneCount,
  saveNotes,
}: UseHostPlayerNotesOptions) {
  // null = no unsaved edits, show the server snapshot.
  const [draft, setDraft] = useState<HostPlayerNotesState | null>(null);
  const notesByPlayer = draft ?? savedNotes ?? EMPTY_NOTES;

  const saveRef = useRef(saveNotes);
  saveRef.current = saveNotes;
  const pendingRef = useRef<HostPlayerNotesState | null>(null);

  useEffect(() => {
    if (!draft) {
      return;
    }
    pendingRef.current = draft;

    const timer = window.setTimeout(() => {
      pendingRef.current = null;
      void saveRef.current(draft).then((ack) => {
        // On failure the draft stays on screen and is re-sent with the next edit.
        if (ack.ok) {
          setDraft((current) => (current === draft ? null : current));
        }
      });
    }, NOTES_SAVE_DELAY_MS);

    return () => window.clearTimeout(timer);
  }, [draft]);

  // Flush edits typed right before the console unmounts.
  useEffect(
    () => () => {
      if (pendingRef.current) {
        void saveRef.current(pendingRef.current);
      }
    },
    [],
  );

  const normalizedNotes = useMemo(() => {
    const next: HostPlayerNotesState = {};

    for (const playerId of playerIds) {
      next[playerId] = normalizePlayerNotesGrid(
        notesByPlayer[playerId],
        sceneCount,
      );
    }

    return next;
  }, [notesByPlayer, playerIds, sceneCount]);

  const setCell = useCallback(
    (playerId: string, rowIndex: number, sceneIndex: number, value: string) => {
      setDraft((current) => {
        const base = current ?? savedNotes ?? EMPTY_NOTES;
        const grid = normalizePlayerNotesGrid(base[playerId], sceneCount);
        const nextGrid = grid.map((row, rowIdx) =>
          rowIdx === rowIndex
            ? row.map((cell, colIdx) => (colIdx === sceneIndex ? value : cell))
            : [...row],
        );

        return {
          ...base,
          [playerId]: nextGrid,
        };
      });
    },
    [sceneCount, savedNotes],
  );

  return {
    notesByPlayer: normalizedNotes,
    setCell,
  };
}
