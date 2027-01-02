"use client";

import { useLocale, useTranslations } from "next-intl";
import { usePendingRouter } from "@/hooks/use-pending-router";
import { useState, type FormEvent } from "react";
import { FormCard } from "@/components/shared/form-card";
import { TextField } from "@/components/shared/text-field";
import { routes } from "@/lib/routes";
import { sendJson } from "@/lib/send-json";

type ResetPasswordFormProps = {
  token: string;
  username: string;
};

/** New password for an approved request. */
export function ResetPasswordForm({ token, username }: ResetPasswordFormProps) {
  const t = useTranslations("bridge");
  const tRecovery = useTranslations("recovery");
  const locale = useLocale();
  const router = usePendingRouter();
  const [error, setError] = useState<string | null>(null);
  const [isSending, setIsBusy] = useState(false);
  const isBusy = isSending || router.isPending;

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setIsBusy(true);
    setError(null);
    const { code } = await sendJson("/api/auth/reset-password", "POST", {
      ...fields,
      token,
    });
    setIsBusy(false);
    if (code !== null) {
      setError(
        tRecovery.has(`errors.${code}`) && code !== "INVALID"
          ? tRecovery(`errors.${code}`)
          : t("resetFailed"),
      );
      return;
    }
    router.push(routes.account.login(locale, { isAfterPasswordReset: true }));
  };

  return (
    <FormCard
      onSubmit={onSubmit}
      submitLabel={t("resetPassword")}
      isBusy={isBusy}
      error={error}
    >
      <p className="text-lg font-medium break-words">
        {tRecovery("approved", { username })}
      </p>
      {/* Lets a password manager save the new password under the right login. */}
      <input type="hidden" autoComplete="username" value={username} readOnly />
      <TextField
        label={t("newPassword")}
        name="password"
        type="password"
        required
        minLength={8}
        maxLength={128}
        autoComplete="new-password"
      />
      <TextField
        label={t("confirmPassword")}
        name="confirmPassword"
        type="password"
        required
        minLength={8}
        maxLength={128}
        autoComplete="new-password"
      />
    </FormCard>
  );
}
