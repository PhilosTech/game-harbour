"use client";

import { useLocale, useTranslations } from "next-intl";
import { usePendingRouter } from "@/hooks/use-pending-router";
import { useState, type FormEvent } from "react";
import { FormCard } from "@/components/shared/form-card";
import { TextField } from "@/components/shared/text-field";
import { routes } from "@/lib/routes";
import { sendJson } from "@/lib/send-json";

export function AdminLoginForm() {
  const t = useTranslations("admin.login");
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
    const { code } = await sendJson("/api/admin/session", "POST", fields);
    setIsBusy(false);
    if (code !== null) {
      setError(t(t.has(`errors.${code}`) ? `errors.${code}` : "errors.UNKNOWN"));
      return;
    }
    router.replace(routes.admin.overview(locale));
    router.refresh();
  };

  return (
    <FormCard
      onSubmit={onSubmit}
      submitLabel={t("submit")}
      isBusy={isBusy}
      error={error}
    >
      <TextField label={t("username")} name="username" required autoComplete="username" />
      <TextField
        label={t("password")}
        name="password"
        type="password"
        required
        autoComplete="current-password"
      />
    </FormCard>
  );
}
