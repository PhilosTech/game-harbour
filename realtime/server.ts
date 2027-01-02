import { config } from "dotenv";
import { randomUUID } from "crypto";
import { createServer } from "http";
import { Server, type Socket } from "socket.io";
import { db } from "../src/lib/db";
import {
  HOST_ONLY_EVENT_TYPES,
  type RoomEventPayload,
} from "../src/session-engine/room-events";
import { planPlayerCheckRoll } from "../src/session-engine/room-checks";
import {
  planHostAction,
  type HostActionContext,
} from "../src/session-engine/room-host-actions";
import { linkToRoll } from "../src/session-engine/room-outcomes";
import { parseHostAction } from "../src/session-engine/room-host-action-schema";
import { planHelpOffer, planTaskChoice, planWayChange } from "../src/session-engine/room-tasks";
import { sanitizeStateForPlayers } from "../src/session-engine/room-sanitize";
import {
  appendSessionEvent,
  claimHeroSlot,
  endLiveSession,
  getRoomState,
  getLiveSessionForHost,
  markPlayerReady,
  rerollPlayerTraits,
  SessionError,
  startLiveSession,
  verifyPlayerInSession,
} from "../src/server/sessions";

config();

const port = Number(process.env.REALTIME_PORT ?? 3001);
const appOrigin = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

const httpServer = createServer();
const io = new Server(httpServer, {
  cors: {
    origin: appOrigin,
    methods: ["GET", "POST"],
  },
});

type JoinPayload = {
  sessionId: string;
  role: "host" | "player";
  hostId?: string;
  playerId?: string;
};

type HostActionPayload = {
  sessionId: string;
  hostId: string;
  event: unknown;
};

type PlayerCheckRollPayload = {
  sessionId: string;
  playerId: string;
  requestId: string;
};

type PlayerTaskChoicePayload = {
  sessionId: string;
  playerId: string;
  taskId: string;
  optionIndex: number;
};

type PlayerHelpOfferPayload = {
  sessionId: string;
  playerId: string;
  taskId: string;
  offered: boolean;
};

type PlayerLobbyActionPayload = {
  sessionId: string;
  playerId: string;
  action: "claim_slot" | "reroll_traits" | "mark_ready";
  heroSlotId?: string;
};

function roomChannel(sessionId: string) {
  return `session:${sessionId}`;
}

function hostChannel(sessionId: string) {
  return `session:${sessionId}:host`;
}

function playerChannel(sessionId: string, playerId: string) {
  return `session:${sessionId}:player:${playerId}`;
}

const actionContext: HostActionContext = {
  newId: () => randomUUID(),
  rng: Math.random,
};

async function broadcastEvent(
  sessionId: string,
  payload: RoomEventPayload,
  persistedId: string,
) {
  const envelope = {
    ...payload,
    id: persistedId,
    createdAt: new Date().toISOString(),
  };

  if (HOST_ONLY_EVENT_TYPES.has(payload.type)) {
    io.to(hostChannel(sessionId)).emit("room:event", envelope);
    return;
  }

  io.to(roomChannel(sessionId)).emit("room:event", envelope);
}

async function persistAndBroadcast(
  sessionId: string,
  events: RoomEventPayload[],
) {
  let rollEventId: string | null = null;
  for (const planned of events) {
    const event = linkToRoll(planned, rollEventId);
    const record = await appendSessionEvent(sessionId, event);
    if (event.type === "check_rolled") rollEventId = record.id;
    await broadcastEvent(sessionId, event, record.id);
  }
}

async function emitRoomState(sessionId: string, { hostOnly = false } = {}) {
  const state = await getRoomState(sessionId);
  if (!state) {
    return;
  }

  if (!hostOnly) {
    const playerChannels = state.players.map((player) =>
      playerChannel(sessionId, player.id),
    );
    io.to(roomChannel(sessionId))
      // The player view would wipe the host's console for a moment and reset its forms.
      .except([...playerChannels, hostChannel(sessionId)])
      .emit("room:state", sanitizeStateForPlayers(state));
    for (const player of state.players) {
      io.to(playerChannel(sessionId, player.id)).emit(
        "room:state",
        sanitizeStateForPlayers(state, player.id),
      );
    }
  }
  io.to(hostChannel(sessionId)).emit("room:state", state);
}

io.on("connection", (socket: Socket) => {
  socket.on(
    "room:join",
    async (payload: JoinPayload, ack?: (result: unknown) => void) => {
      try {
        const session = await db.liveSession.findUnique({
          where: { id: payload.sessionId },
        });

        if (!session) {
          ack?.({ ok: false, error: "Session not found" });
          return;
        }

        if (payload.role === "host") {
          if (!payload.hostId || session.hostId !== payload.hostId) {
            ack?.({ ok: false, error: "Forbidden" });
            return;
          }
          socket.join(roomChannel(session.id));
          socket.join(hostChannel(session.id));
        } else {
          if (
            !payload.playerId ||
            !(await verifyPlayerInSession(session.id, payload.playerId))
          ) {
            ack?.({ ok: false, error: "Invalid player" });
            return;
          }
          socket.join(roomChannel(session.id));
          socket.join(playerChannel(session.id, payload.playerId));
        }

        const state = await getRoomState(session.id);
        const clientState =
          payload.role === "host" || !state
            ? state
            : sanitizeStateForPlayers(state, payload.playerId);

        ack?.({ ok: true, state: clientState });
        socket.emit("room:state", clientState);

        // Joining goes through the API, so the waiting host learns about the player here.
        if (payload.role !== "host" && state?.phase === "LOBBY") {
          await emitRoomState(session.id, { hostOnly: true });
        }
      } catch {
        ack?.({ ok: false, error: "Join failed" });
      }
    },
  );

  socket.on(
    "host:action",
    async (payload: HostActionPayload, ack?: (result: unknown) => void) => {
      try {
        await getLiveSessionForHost(payload.sessionId, payload.hostId);

        const parsed = parseHostAction(payload.event);
        if (!parsed.ok) {
          ack?.({ ok: false, error: parsed.error });
          return;
        }
        const action = parsed.action;
        // Players must not notice a hidden roll, not even as a state refresh.
        const hostOnly = action.type === "hidden_rolled";

        if (action.type === "session_started") {
          const record = await startLiveSession(
            payload.sessionId,
            payload.hostId,
          );
          await broadcastEvent(
            payload.sessionId,
            { type: "session_started" },
            record.id,
          );
        } else if (action.type === "session_ended") {
          await endLiveSession(payload.sessionId, payload.hostId);
          await broadcastEvent(
            payload.sessionId,
            { type: "session_ended" },
            `end-${payload.sessionId}`,
          );
        } else {
          const state = await getRoomState(payload.sessionId);
          if (!state) {
            ack?.({ ok: false, error: "Session not found" });
            return;
          }

          const plan = planHostAction(action, state, actionContext);
          if (!plan.ok) {
            ack?.({ ok: false, error: plan.error });
            return;
          }
          await persistAndBroadcast(payload.sessionId, plan.events);
        }

        await emitRoomState(payload.sessionId, { hostOnly });
        ack?.({ ok: true });
      } catch (error) {
        ack?.({
          ok: false,
          error: error instanceof Error ? error.message : "Action failed",
        });
      }
    },
  );

  socket.on(
    "player:lobby_action",
    async (
      payload: PlayerLobbyActionPayload,
      ack?: (result: unknown) => void,
    ) => {
      try {
        if (
          !(await verifyPlayerInSession(payload.sessionId, payload.playerId))
        ) {
          ack?.({ ok: false, error: "Invalid player" });
          return;
        }

        if (payload.action === "claim_slot") {
          if (!payload.heroSlotId) {
            ack?.({ ok: false, error: "Hero slot is required" });
            return;
          }
          await claimHeroSlot(
            payload.sessionId,
            payload.playerId,
            payload.heroSlotId,
          );
        } else if (payload.action === "reroll_traits") {
          await rerollPlayerTraits(payload.sessionId, payload.playerId);
        } else if (payload.action === "mark_ready") {
          await markPlayerReady(payload.sessionId, payload.playerId);
        } else {
          ack?.({ ok: false, error: "Unknown action" });
          return;
        }

        await emitRoomState(payload.sessionId);
        ack?.({ ok: true });
      } catch (error) {
        if (error instanceof SessionError) {
          ack?.({ ok: false, error: error.message, code: error.code });
          return;
        }
        ack?.({ ok: false, error: "Lobby action failed" });
      }
    },
  );

  socket.on(
    "player:check_roll",
    async (
      payload: PlayerCheckRollPayload,
      ack?: (result: unknown) => void,
    ) => {
      try {
        if (
          !(await verifyPlayerInSession(payload.sessionId, payload.playerId))
        ) {
          ack?.({ ok: false, error: "Invalid player" });
          return;
        }

        const state = await getRoomState(payload.sessionId);
        if (!state) {
          ack?.({ ok: false, error: "Session not found" });
          return;
        }

        const plan = planPlayerCheckRoll(
          state,
          payload.playerId,
          String(payload.requestId ?? ""),
          actionContext.rng,
        );
        if (!plan.ok) {
          ack?.({ ok: false, error: plan.error });
          return;
        }

        await persistAndBroadcast(payload.sessionId, plan.events);
        await emitRoomState(payload.sessionId);
        ack?.({ ok: true });
      } catch {
        ack?.({ ok: false, error: "Roll failed" });
      }
    },
  );

  socket.on(
    "player:task_choice",
    async (
      payload: PlayerTaskChoicePayload,
      ack?: (result: unknown) => void,
    ) => {
      try {
        if (
          !(await verifyPlayerInSession(payload.sessionId, payload.playerId))
        ) {
          ack?.({ ok: false, error: "Invalid player" });
          return;
        }
        const state = await getRoomState(payload.sessionId);
        if (!state) {
          ack?.({ ok: false, error: "Session not found" });
          return;
        }

        const plan = planTaskChoice(
          state,
          payload.playerId,
          String(payload.taskId ?? ""),
          Number(payload.optionIndex),
          actionContext.newId,
        );
        if (!plan.ok) {
          ack?.({ ok: false, error: plan.error });
          return;
        }

        await persistAndBroadcast(payload.sessionId, plan.events);
        await emitRoomState(payload.sessionId);
        ack?.({ ok: true });
      } catch {
        ack?.({ ok: false, error: "Choice failed" });
      }
    },
  );

  socket.on(
    "player:task_choice_change",
    async (
      payload: Omit<PlayerTaskChoicePayload, "optionIndex">,
      ack?: (result: unknown) => void,
    ) => {
      try {
        if (
          !(await verifyPlayerInSession(payload.sessionId, payload.playerId))
        ) {
          ack?.({ ok: false, error: "Invalid player" });
          return;
        }
        const state = await getRoomState(payload.sessionId);
        if (!state) {
          ack?.({ ok: false, error: "Session not found" });
          return;
        }

        const plan = planWayChange(state, payload.playerId, String(payload.taskId ?? ""));
        if (!plan.ok) {
          ack?.({ ok: false, error: plan.error });
          return;
        }

        await persistAndBroadcast(payload.sessionId, plan.events);
        await emitRoomState(payload.sessionId);
        ack?.({ ok: true });
      } catch {
        ack?.({ ok: false, error: "Change failed" });
      }
    },
  );

  socket.on(
    "player:help_offer",
    async (
      payload: PlayerHelpOfferPayload,
      ack?: (result: unknown) => void,
    ) => {
      try {
        if (
          !(await verifyPlayerInSession(payload.sessionId, payload.playerId))
        ) {
          ack?.({ ok: false, error: "Invalid player" });
          return;
        }
        const state = await getRoomState(payload.sessionId);
        if (!state) {
          ack?.({ ok: false, error: "Session not found" });
          return;
        }

        const plan = planHelpOffer(
          state,
          payload.playerId,
          String(payload.taskId ?? ""),
          payload.offered === true,
        );
        if (!plan.ok) {
          ack?.({ ok: false, error: plan.error });
          return;
        }

        await persistAndBroadcast(payload.sessionId, [plan.event]);
        await emitRoomState(payload.sessionId);
        ack?.({ ok: true });
      } catch {
        ack?.({ ok: false, error: "Offer failed" });
      }
    },
  );
});

httpServer.listen(port, () => {
  console.log(`Realtime server listening on http://localhost:${port}`);
});
