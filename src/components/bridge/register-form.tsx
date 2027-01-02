"use client";

import { WaitingText } from "@/components/shared/waiting-text";
import { BusyLabel } from "@/components/shared/busy-label";
import { FieldStatus } from "@/components/shared/field-status";
import { TextField } from "@/components/shared/text-field";
import { signIn } from "next-auth/react";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { usePendingRouter } from "@/hooks/use-pending-router";
import { FormEvent, useState } from "react";
import { routes } from "@/lib/routes";

type UsernameCheckState =
  | "idle"
  | "checking"
  | "available"
  | "taken"
  | "invalid";

export function RegisterForm() {
  const t = useTranslations("bridge");
  const locale = useLocale();
  const router = usePendingRouter();
  const [error, setError] = useState<string | null>(null);
  const [isSending, setIsLoading] = useState(false);
  const isLoading = isSending || router.isPending;
  const [usernameCheck, setUsernameCheck] =
    useState<UsernameCheckState>("idle");

  const checkUsername = async (username: string) => {
    const trimmed = username.trim();
    if (!trimmed) {
      setUsernameCheck("idle");
      return;
    }

    setUsernameCheck("checking");

    const data = await fetch(
      `/api/auth/username-available?username=${encodeURIComponent(trimmed)}`,
    )
      .then((response) => response.json() as Promise<{ available: boolean; valid: boolean }>)
      .catch(() => null);
    // The server checks the name again on submit.
    if (!data) {
      setUsernameCheck("idle");
      return;
    }

    if (!data.valid) {
      setUsernameCheck("invalid");
      return;
    }

    setUsernameCheck(data.available ? "available" : "taken");
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (usernameCheck === "taken" || usernameCheck === "invalid") {
      return;
    }

    setIsLoading(true);
    setError(null);

    const formData = new FormData(event.currentTarget);
    const username = String(formData.get("username") ?? "");
    const password = String(formData.get("password") ?? "");
    const displayName = String(formData.get("displayName") ?? "");
    const recoveryWord = String(formData.get("recoveryWord") ?? "");

    const registerResponse = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username,
        password,
        displayName: displayName || undefined,
        recoveryWord,
      }),
    }).catch(() => null);

    if (!registerResponse?.ok) {
      const data = (await registerResponse?.json().catch(() => null)) as { error?: string } | null | undefined;
      setError(data?.error ?? t("registerFailed"));
      setIsLoading(false);
      return;
    }

    const signInResult = await signIn("credentials", {
      username,
      password,
      redirect: false,
    }).catch(() => ({ error: "NETWORK" }));

    setIsLoading(false);

    if (signInResult?.error) {
      router.push(routes.account.login(locale));
      return;
    }

    router.push(routes.chronicles.bridge(locale));
    router.refresh();
  };

  return (
    <form
      onSubmit={onSubmit}
      className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-xl shadow-black/20"
    >
      <p className="rounded-xl border border-amber-900/40 bg-amber-950/30 px-3 py-2 text-sm text-amber-100">
        {t("usernameRememberWarning")}
      </p>
      <label className="block space-y-2">
        <span className="text-sm text-muted">{t("username")}</span>
        <input
          name="username"
          type="text"
          required
          minLength={3}
          maxLength={32}
          pattern="[a-zA-Z0-9_-]+"
          autoComplete="username"
          onBlur={(event) => checkUsername(event.target.value)}
          className="min-h-11 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-accent"
        />
        {usernameCheck === "checking" ? (
          <FieldStatus tone="muted">
            <WaitingText>{t("usernameChecking")}</WaitingText>
          </FieldStatus>
        ) : null}
        {usernameCheck === "available" ? (
          <FieldStatus tone="success">{t("usernameAvailable")}</FieldStatus>
        ) : null}
        {usernameCheck === "taken" ? (
          <FieldStatus tone="error">{t("usernameTaken")}</FieldStatus>
        ) : null}
        {usernameCheck === "invalid" ? (
          <FieldStatus tone="error">{t("usernameInvalid")}</FieldStatus>
        ) : null}
      </label>
      <label className="block space-y-2">
        <span className="text-sm text-muted">{t("displayName")}</span>
        <input
          name="displayName"
          type="text"
          maxLength={64}
          autoComplete="nickname"
          className="min-h-11 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-accent"
        />
      </label>
      <label className="block space-y-2">
        <span className="text-sm text-muted">{t("password")}</span>
        <input
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          className="min-h-11 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-accent"
        />
      </label>
      <TextField
        label={t("recoveryWord")}
        hint={t("recoveryWordHint")}
        name="recoveryWord"
        required
        minLength={3}
        maxLength={64}
        autoComplete="off"
      />
      {error ? (
        <p className="text-sm text-red-400" role="alert">
          {error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={
          isLoading || usernameCheck === "taken" || usernameCheck === "invalid"
        }
        className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-accent text-sm font-semibold text-background hover:bg-accent-hover disabled:opacity-60"
      >
        <BusyLabel isBusy={isLoading}>{t("register")}</BusyLabel>
      </button>
      <p className="text-center text-sm text-muted">
        <Link
          href={routes.account.login(locale)}
          className="underline hover:text-foreground"
        >
          {t("hasAccount")}
        </Link>
      </p>
    </form>
  );
}
