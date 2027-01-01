import { createHmac, timingSafeEqual } from "node:crypto";
import { deriveKey } from "@/lib/secret-box";

export const ADMIN_USERNAME = "superadmin";
export const ADMIN_COOKIE = "gh_admin";
export const ADMIN_SESSION_MS = 12 * 60 * 60 * 1000;
const MIN_PASSWORD_LENGTH = 16;

/** Null switches the admin area off: no password in the environment, or a weak one. */
export function getAdminPassword(): string | null {
  const password = process.env.ADMIN_PASSWORD?.trim() ?? "";
  return password.length >= MIN_PASSWORD_LENGTH ? password : null;
}

/** The password is part of the key, so changing it signs every admin session out. */
function sign(text: string, password: string): Buffer {
  const key = Buffer.concat([deriveKey("admin-session"), Buffer.from(password)]);
  return createHmac("sha256", key).update(text).digest();
}

export function isAdminPassword(input: string): boolean {
  const password = getAdminPassword();
  if (!password) return false;
  return timingSafeEqual(
    sign(`password:${input}`, password),
    sign(`password:${password}`, password),
  );
}

export function createAdminToken(now = Date.now()): string | null {
  const password = getAdminPassword();
  if (!password) return null;
  const expiresAt = String(now + ADMIN_SESSION_MS);
  return `${expiresAt}.${sign(`session:${expiresAt}`, password).toString("base64url")}`;
}

export function isAdminTokenValid(
  token: string | undefined,
  now = Date.now(),
): boolean {
  const password = getAdminPassword();
  const [expiresAt, signature] = token?.split(".") ?? [];
  if (!password || !expiresAt || !signature) return false;
  const given = Buffer.from(signature, "base64url");
  const expected = sign(`session:${expiresAt}`, password);
  return (
    given.length === expected.length &&
    timingSafeEqual(given, expected) &&
    Number(expiresAt) > now
  );
}
