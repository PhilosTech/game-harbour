"use client";

import { signOut } from "next-auth/react";
import { useLocale, useTranslations } from "next-intl";
import { routes } from "@/lib/routes";

export function SignOutButton() {
  const t = useTranslations("bridge");
  const locale = useLocale();

  return (
    <button
      type="button"
      onClick={() => signOut({ callbackUrl: routes.account.login(locale) })}
      className="min-h-12 rounded-xl border border-border bg-background/80 px-4 text-sm hover:border-accent"
    >
      {t("signOut")}
    </button>
  );
}
