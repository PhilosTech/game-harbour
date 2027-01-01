import bcrypt from "bcryptjs";
import { z } from "zod";
import { ADMIN_USERNAME } from "@/lib/admin-session";
import { db } from "@/lib/db";
import { sealText } from "@/lib/secret-box";
import { recoveryWordSchema } from "@/server/host-recovery";

export const usernameSchema = z
  .string()
  .min(3)
  .max(32)
  .regex(/^[a-zA-Z0-9_-]+$/, "Username: letters, numbers, _ and - only");

export const registerHostSchema = z.object({
  username: usernameSchema,
  password: z.string().min(8).max(128),
  displayName: z.string().min(1).max(64).optional(),
  recoveryWord: recoveryWordSchema,
});

export class HostError extends Error {
  constructor(
    message: string,
    public code: "TAKEN" | "DISABLED",
  ) {
    super(message);
    this.name = "HostError";
  }
}

export function normalizeUsername(username: string): string {
  return username.trim().toLowerCase();
}

export async function registerHost(input: z.infer<typeof registerHostSchema>) {
  if (process.env.ALLOW_HOST_REGISTRATION === "false") {
    throw new HostError("Registration is disabled", "DISABLED");
  }

  const data = registerHostSchema.parse(input);
  const username = normalizeUsername(data.username);

  if (!(await isUsernameAvailable(username))) {
    throw new HostError("Username is already taken", "TAKEN");
  }

  const passwordHash = await bcrypt.hash(data.password, 12);

  return db.user.create({
    data: {
      username,
      displayName: data.displayName?.trim() || username,
      passwordHash,
      recoveryWord: sealText(data.recoveryWord),
      role: "HOST",
    },
    select: {
      id: true,
      username: true,
      displayName: true,
    },
  });
}

export async function findHostByUsername(username: string) {
  return db.user.findUnique({
    where: { username: normalizeUsername(username) },
  });
}

export async function isUsernameAvailable(username: string): Promise<boolean> {
  const parsed = usernameSchema.safeParse(username);
  if (!parsed.success) {
    return false;
  }

  const normalized = normalizeUsername(parsed.data);
  if (normalized === ADMIN_USERNAME) {
    return false;
  }

  const existing = await db.user.findUnique({
    where: { username: normalized },
    select: { id: true },
  });

  return !existing;
}
