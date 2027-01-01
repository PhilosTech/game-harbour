import { ResetRequestStatus } from "@prisma/client";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "@/lib/db";
import { createSecretToken, hashToken, sealText } from "@/lib/secret-box";

const MAX_PENDING_REQUESTS = 100;

const hint = z.string().trim().max(100).default("");

export const resetRequestSchema = z
  .object({
    username: hint,
    recoveryWord: hint,
    game: hint,
    note: z.string().trim().max(500).default(""),
  })
  .refine(({ username, recoveryWord, game }) =>
    Boolean(username || recoveryWord || game),
  );

export const newPasswordSchema = z
  .object({
    token: z.string().min(20).max(100),
    password: z.string().min(8).max(128),
    confirmPassword: z.string().max(128),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
  });

export type ResetRequestView =
  | { state: "pending" | "rejected" | "used" | "expired" }
  | { state: "approved"; username: string };

/** Returns the secret link token: whoever asked is the only one who gets it. */
export async function createResetRequest(
  input: z.infer<typeof resetRequestSchema>,
): Promise<string | null> {
  const pending = await db.passwordResetRequest.count({
    where: { status: ResetRequestStatus.PENDING },
  });
  if (pending >= MAX_PENDING_REQUESTS) return null;

  const token = createSecretToken();
  await db.passwordResetRequest.create({
    data: {
      tokenHash: hashToken(token),
      usernameHint: input.username,
      recoveryHint: input.recoveryWord ? sealText(input.recoveryWord) : null,
      gameHint: input.game,
      note: input.note,
    },
  });
  return token;
}

export async function getResetRequestView(
  token: string,
): Promise<ResetRequestView | null> {
  const request = await db.passwordResetRequest.findUnique({
    where: { tokenHash: hashToken(token) },
    select: {
      status: true,
      expiresAt: true,
      user: { select: { username: true } },
    },
  });
  if (!request) return null;
  if (request.status === ResetRequestStatus.PENDING) return { state: "pending" };
  if (request.status === ResetRequestStatus.REJECTED) return { state: "rejected" };
  if (request.status === ResetRequestStatus.USED) return { state: "used" };
  if (!request.user || !request.expiresAt || request.expiresAt < new Date()) {
    return { state: "expired" };
  }
  return { state: "approved", username: request.user.username };
}

/** False when the link is unknown, used, not approved or too old. */
export async function setPasswordByToken(
  input: z.infer<typeof newPasswordSchema>,
): Promise<boolean> {
  const tokenHash = hashToken(input.token);
  const passwordHash = await bcrypt.hash(input.password, 12);

  return db.$transaction(async (tx) => {
    // The conditional update makes the link single-use even for parallel calls.
    const { count } = await tx.passwordResetRequest.updateMany({
      where: {
        tokenHash,
        status: ResetRequestStatus.APPROVED,
        userId: { not: null },
        expiresAt: { gt: new Date() },
      },
      data: { status: ResetRequestStatus.USED },
    });
    if (count === 0) return false;
    const { userId } = await tx.passwordResetRequest.findUniqueOrThrow({
      where: { tokenHash },
      select: { userId: true },
    });
    if (!userId) return false;
    await tx.user.update({ where: { id: userId }, data: { passwordHash } });
    // Other open links for this host must not change the new password.
    await tx.passwordResetRequest.updateMany({
      where: { userId, status: ResetRequestStatus.APPROVED },
      data: { status: ResetRequestStatus.USED },
    });
    return true;
  });
}
