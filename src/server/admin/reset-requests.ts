import { ResetRequestStatus } from "@prisma/client";
import { z } from "zod";
import { db } from "@/lib/db";
import { matchRecovery, scoreMatch } from "@/lib/recovery-match";
import { createSecretToken, hashToken, openText } from "@/lib/secret-box";
import { AdminError } from "@/server/admin/admin-error";

const LINK_LIFETIME_MS = 24 * 60 * 60 * 1000;
const MAX_CANDIDATES = 3;

export const resetDecisionSchema = z.discriminatedUnion("decision", [
  z.object({ decision: z.literal("approve"), hostId: z.string().min(1) }),
  z.object({ decision: z.literal("reject") }),
]);

const linkExpiry = () => new Date(Date.now() + LINK_LIFETIME_MS);

export async function listPendingResetRequests() {
  const [requests, hosts] = await Promise.all([
    db.passwordResetRequest.findMany({
      where: { status: ResetRequestStatus.PENDING },
      orderBy: { createdAt: "asc" },
    }),
    db.user.findMany({
      select: {
        id: true,
        username: true,
        displayName: true,
        recoveryWord: true,
        games: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { titleRu: true, titleEn: true },
        },
      },
    }),
  ]);

  const facts = hosts.map(({ games, recoveryWord, ...host }) => ({
    ...host,
    recoveryWord: openText(recoveryWord),
    gameTitles: games
      .flatMap(({ titleRu, titleEn }) => [titleRu, titleEn])
      .filter(Boolean),
  }));

  return requests.map((request) => {
    const hints = {
      username: request.usernameHint,
      recoveryWord: openText(request.recoveryHint) ?? "",
      game: request.gameHint,
    };
    const candidates = facts
      .map((host) => ({ ...host, match: matchRecovery(hints, host) }))
      .filter(({ match }) => scoreMatch(match) > 0)
      .sort((a, b) => scoreMatch(b.match) - scoreMatch(a.match))
      .slice(0, MAX_CANDIDATES);
    return {
      id: request.id,
      createdAt: request.createdAt,
      note: request.note,
      hints,
      candidates,
    };
  });
}

export type AdminResetRequest = Awaited<
  ReturnType<typeof listPendingResetRequests>
>[number];
export type ResetCandidate = AdminResetRequest["candidates"][number];

async function findUsername(hostId: string): Promise<string> {
  const host = await db.user.findUnique({
    where: { id: hostId },
    select: { username: true },
  });
  if (!host) throw new AdminError("Host not found", "NOT_FOUND");
  return host.username;
}

export async function decideResetRequest(
  requestId: string,
  input: z.infer<typeof resetDecisionSchema>,
): Promise<void> {
  const isApproved = input.decision === "approve";
  const target = isApproved ? await findUsername(input.hostId) : requestId;

  await db.$transaction(async (tx) => {
    const { count } = await tx.passwordResetRequest.updateMany({
      where: { id: requestId, status: ResetRequestStatus.PENDING },
      data: isApproved
        ? {
            status: ResetRequestStatus.APPROVED,
            userId: input.hostId,
            expiresAt: linkExpiry(),
          }
        : { status: ResetRequestStatus.REJECTED },
    });
    if (count === 0) {
      throw new AdminError("Request is already decided", "ALREADY_DECIDED");
    }
    await tx.adminAction.create({
      data: { action: isApproved ? "RESET_APPROVED" : "RESET_REJECTED", target },
    });
  });
}

/** A link for a host who asked in person, without a request on the site. */
export async function createResetLink(hostId: string): Promise<{ token: string }> {
  const username = await findUsername(hostId);
  const token = createSecretToken();
  await db.$transaction([
    db.passwordResetRequest.create({
      data: {
        tokenHash: hashToken(token),
        status: ResetRequestStatus.APPROVED,
        userId: hostId,
        expiresAt: linkExpiry(),
      },
    }),
    db.adminAction.create({ data: { action: "RESET_LINK", target: username } }),
  ]);
  return { token };
}
