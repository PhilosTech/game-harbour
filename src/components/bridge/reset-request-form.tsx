"use client";

import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { usePendingRouter } from "@/hooks/use-pending-router";
import { useEffect, useState, type FormEvent } from "react";
import { FormCard } from "@/components/shared/form-card";
import { TextField } from "@/components/shared/text-field";
import { routes } from "@/lib/routes";
import { sendJson } from "@/lib/send-json";

const LAST_REQUEST_KEY = "gh-reset-request";

export function ResetRequestForm() {
  const t = useTranslations("recovery");
  const locale = useLocale();
  const router = usePendingRouter();
  const [lastToken, setLastToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSending, setIsBusy] = useState(false);
  const isBusy = isSending || router.isPending;

  useEffect(() => {
    setLastToken(localStorage.getItem(LAST_REQUEST_KEY));
  }, []);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setIsBusy(true);
    setError(null);
    const { data, code } = await sendJson<{ token: string }>(
      "/api/auth/reset-requests",
      "POST",
      fields,
    );
    setIsBusy(false);
    if (code !== null) {
      setError(t(t.has(`errors.${code}`) ? `errors.${code}` : "errors.UNKNOWN"));
      return;
    }
    localStorage.setItem(LAST_REQUEST_KEY, data.token);
    router.push(routes.account.resetRequest(locale, data.token));
  };

  return (
    <FormCard
      onSubmit={onSubmit}
      submitLabel={t("submit")}
      isBusy={isBusy}
      error={error}
      footer={
        <p className="text-center text-sm text-muted">
          <Link
            href={routes.account.login(locale)}
            className="underline hover:text-foreground"
          >
            {t("toLogin")}
          </Link>
        </p>
      }
    >
      <p className="text-sm text-muted">{t("hint")}</p>
      {lastToken ? (
        <Link
          href={routes.account.resetRequest(locale, lastToken)}
          className="flex min-h-11 items-center justify-center rounded-xl border border-accent/60 px-3 text-center text-sm text-accent hover:border-accent"
        >
          {t("openRequest")}
        </Link>
      ) : null}
      <TextField
        label={t("username")}
        name="username"
        maxLength={100}
        autoComplete="username"
      />
      <TextField
        label={t("recoveryWord")}
        name="recoveryWord"
        maxLength={100}
        autoComplete="off"
      />
      <TextField label={t("game")} name="game" maxLength={100} autoComplete="off" />
      <TextField
        label={`${t("note")} (${t("optional")})`}
        name="note"
        maxLength={500}
        autoComplete="off"
      />
    </FormCard>
  );
}
