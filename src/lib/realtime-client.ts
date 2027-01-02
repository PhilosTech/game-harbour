import { io, type Socket } from "socket.io-client";
import type { RoomState } from "@/session-engine/room-events";

let socket: Socket | null = null;

export function getRealtimeUrl(): string {
  return process.env.NEXT_PUBLIC_REALTIME_URL ?? "http://localhost:3001";
}

export function getRealtimeSocket(): Socket {
  if (!socket) {
    socket = io(getRealtimeUrl(), {
      autoConnect: false,
      transports: ["websocket", "polling"],
    });
  }
  return socket;
}

export type JoinAck = {
  ok: boolean;
  error?: string;
  state?: RoomState;
};

export type ActionAck = {
  ok: boolean;
  error?: string;
};

/** `error` of an action the server did not answer in time. */
export const NO_REPLY = "NO_REPLY";
const REPLY_TIMEOUT_MS = 15_000;

/** Always settles: without the limit a lost connection would block the button for good. */
export function emitWithReply(event: string, payload: unknown): Promise<ActionAck> {
  return new Promise((resolve) => {
    getRealtimeSocket()
      .timeout(REPLY_TIMEOUT_MS)
      .emit(event, payload, (error: Error | null, ack: ActionAck) =>
        resolve(error ? { ok: false, error: NO_REPLY } : ack),
      );
  });
}
