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
      data-leaves-page=""
      onClick={() => signOut({ callbackUrl: routes.account.login(locale) })}
      className="min-h-[2.875rem] w-full rounded-xl border border-border bg-card/95 px-4 text-sm whitespace-nowrap hover:border-accent"
    >
      {t("signOut")}
    </button>
  );
}
