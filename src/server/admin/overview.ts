import {
  GameVisibility,
  ResetRequestStatus,
  SessionPhase,
} from "@prisma/client";
import { db } from "@/lib/db";

const DAY_MS = 24 * 60 * 60 * 1000;
const NEW_HOST_DAYS = 30;
const SHOWN_ACTIONS = 20;

export async function getAdminOverview() {
  const now = Date.now();
  const [hosts, newHosts, publicGames, privateGames, rooms, actions] =
    await Promise.all([
      db.user.count(),
      db.user.count({
        where: { createdAt: { gt: new Date(now - NEW_HOST_DAYS * DAY_MS) } },
      }),
      db.gameTemplate.count({ where: { visibility: GameVisibility.PUBLIC } }),
      db.gameTemplate.count({ where: { visibility: GameVisibility.PRIVATE } }),
      // Older rooms were most likely left open by mistake.
      db.liveSession.count({
        where: {
          phase: { not: SessionPhase.ENDED },
          createdAt: { gt: new Date(now - DAY_MS) },
        },
      }),
      db.adminAction.findMany({
        orderBy: { createdAt: "desc" },
        take: SHOWN_ACTIONS,
      }),
    ]);
  return { stats: { hosts, newHosts, publicGames, privateGames, rooms }, actions };
}

export async function countPendingResetRequests(): Promise<number> {
  return db.passwordResetRequest.count({
    where: { status: ResetRequestStatus.PENDING },
  });
}
