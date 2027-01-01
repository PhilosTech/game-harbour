"use client";

import { useLocale } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  getStoredPlayerByRoomCode,
  storePlayerSession,
  type StoredPlayerSession,
} from "@/lib/player-session-storage";
import { routes } from "@/lib/routes";
import type { JoinErrorCode } from "@/lib/session-errors";

export function useJoinRoom() {
  const locale = useLocale();
  const router = useRouter();
  const [errorCode, setErrorCode] = useState<JoinErrorCode | null>(null);
  const [isJoining, setIsJoining] = useState(false);

  const joinRoom = async (roomCode: string, displayName: string) => {
    setIsJoining(true);
    setErrorCode(null);

    try {
      const response = await fetch("/api/sessions/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomCode,
          displayName,
          playerId: getStoredPlayerByRoomCode(roomCode)?.playerId,
        }),
      });
      const data = (await response.json()) as StoredPlayerSession & {
        code?: JoinErrorCode;
      };

      if (!response.ok) {
        setErrorCode(data.code ?? "UNKNOWN");
        setIsJoining(false);
        return;
      }

      storePlayerSession({
        sessionId: data.sessionId,
        roomCode: data.roomCode,
        playerId: data.playerId,
        displayName: data.displayName,
      });
      // The button stays busy until the room page replaces this one.
      router.push(routes.chronicles.playRoom(locale, data.sessionId));
    } catch {
      setErrorCode("UNKNOWN");
      setIsJoining(false);
    }
  };

  return { errorCode, isJoining, joinRoom, clearError: () => setErrorCode(null) };
}
