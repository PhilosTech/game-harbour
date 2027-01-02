"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  emitWithReply,
  getRealtimeSocket,
  type ActionAck,
  type JoinAck,
} from "@/lib/realtime-client";
import type { RoomState } from "@/session-engine/room-events";
import type { HostAction } from "@/session-engine/room-host-action-schema";

type HostJoin = {
  role: "host";
  sessionId: string;
  hostId: string;
};

type PlayerJoin = {
  role: "player";
  sessionId: string;
  playerId: string;
};

type UseRoomSocketOptions = HostJoin | PlayerJoin;

export function useRoomSocket(options: UseRoomSocketOptions | null) {
  const [roomState, setRoomState] = useState<RoomState | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sessionId = options?.sessionId ?? null;
  const role = options?.role ?? null;
  const hostId = options?.role === "host" ? options.hostId : null;
  const playerId = options?.role === "player" ? options.playerId : null;
  const optionsRef = useRef(options);
  optionsRef.current = options;

  useEffect(() => {
    if (!sessionId || !role) {
      return;
    }

    const socket = getRealtimeSocket();
    let isActive = true;

    const onConnect = () => {
      if (!isActive || !optionsRef.current) {
        return;
      }

      setIsConnected(true);
      setError(null);

      const joinPayload =
        optionsRef.current.role === "host"
          ? {
              sessionId: optionsRef.current.sessionId,
              role: "host" as const,
              hostId: optionsRef.current.hostId,
            }
          : {
              sessionId: optionsRef.current.sessionId,
              role: "player" as const,
              playerId: optionsRef.current.playerId,
            };

      socket.emit("room:join", joinPayload, (ack: JoinAck) => {
        if (!isActive) {
          return;
        }
        if (!ack.ok) {
          setError(ack.error ?? "Join failed");
          return;
        }
        if (ack.state) {
          setRoomState(ack.state);
        }
      });
    };

    const onState = (state: RoomState) => {
      if (isActive) {
        setRoomState(state);
      }
    };

    socket.on("connect", onConnect);
    socket.on("room:state", onState);

    if (!socket.connected) {
      socket.connect();
    } else {
      onConnect();
    }

    return () => {
      isActive = false;
      socket.off("connect", onConnect);
      socket.off("room:state", onState);
      socket.disconnect();
    };
  }, [sessionId, role, hostId, playerId]);

  const emitHostAction = useCallback(
    (event: HostAction): Promise<ActionAck> => {
      if (!sessionId || !hostId) {
        return Promise.resolve({ ok: false, error: "Not a host" });
      }
      return emitWithReply("host:action", { sessionId, hostId, event });
    },
    [sessionId, hostId],
  );

  const emitAsPlayer = useCallback(
    (event: string, payload: Record<string, unknown>): Promise<ActionAck> => {
      if (!sessionId || !playerId) {
        return Promise.resolve({ ok: false, error: "Not a player" });
      }
      return emitWithReply(event, { sessionId, playerId, ...payload });
    },
    [sessionId, playerId],
  );

  const submitCheckRoll = useCallback(
    (requestId: string) =>
      emitAsPlayer("player:check_roll", { requestId }),
    [emitAsPlayer],
  );

  const submitTaskChoice = useCallback(
    (taskId: string, optionIndex: number) =>
      emitAsPlayer("player:task_choice", { taskId, optionIndex }),
    [emitAsPlayer],
  );

  const submitWayChange = useCallback(
    (taskId: string) => emitAsPlayer("player:task_choice_change", { taskId }),
    [emitAsPlayer],
  );

  const submitHelpOffer = useCallback(
    (taskId: string, offered: boolean) =>
      emitAsPlayer("player:help_offer", { taskId, offered }),
    [emitAsPlayer],
  );

  const submitLobbyAction = useCallback(
    (action: "claim_slot" | "reroll_traits" | "mark_ready", heroSlotId?: string) =>
      emitAsPlayer("player:lobby_action", { action, heroSlotId }),
    [emitAsPlayer],
  );

  return {
    roomState,
    isConnected,
    error,
    emitHostAction,
    submitCheckRoll,
    submitTaskChoice,
    submitWayChange,
    submitHelpOffer,
    submitLobbyAction,
  };
}
