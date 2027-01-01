import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ADMIN_SESSION_MS,
  createAdminToken,
  isAdminPassword,
  isAdminTokenValid,
} from "@/lib/admin-session";
import { openText, sealText } from "@/lib/secret-box";

const PASSWORD = "test-password-long-enough";

beforeEach(() => {
  vi.stubEnv("AUTH_SECRET", "test-secret");
  vi.stubEnv("ADMIN_PASSWORD", PASSWORD);
});
afterEach(() => vi.unstubAllEnvs());

describe("admin session", () => {
  it("accepts only the exact password", () => {
    expect(isAdminPassword(PASSWORD)).toBe(true);
    expect(isAdminPassword(`${PASSWORD}x`)).toBe(false);
    expect(isAdminPassword("")).toBe(false);
  });

  it("is off without a password or with a short one", () => {
    for (const password of ["", "short"]) {
      vi.stubEnv("ADMIN_PASSWORD", password);
      expect(isAdminPassword(password)).toBe(false);
      expect(createAdminToken()).toBeNull();
    }
  });

  it("expires and rejects a changed expiry", () => {
    const token = createAdminToken(1000) ?? "";
    expect(isAdminTokenValid(token, 2000)).toBe(true);
    expect(isAdminTokenValid(token, 1000 + ADMIN_SESSION_MS)).toBe(false);
    expect(isAdminTokenValid(`9${token}`, 2000)).toBe(false);
    expect(isAdminTokenValid(undefined)).toBe(false);
  });

  it("ends when the password changes", () => {
    const token = createAdminToken() ?? "";
    vi.stubEnv("ADMIN_PASSWORD", "another-password-long-enough");
    expect(isAdminTokenValid(token)).toBe(false);
  });
});

describe("secret box", () => {
  it("opens what it sealed and nothing else", () => {
    const sealed = sealText("слово");
    expect(sealed).not.toContain("слово");
    expect(openText(sealed)).toBe("слово");
    expect(openText("broken")).toBeNull();
    vi.stubEnv("AUTH_SECRET", "other");
    expect(openText(sealed)).toBeNull();
  });
});
