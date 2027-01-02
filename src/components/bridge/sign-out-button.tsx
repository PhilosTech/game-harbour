"use client";

import { signOut } from "next-auth/react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { BusyLabel } from "@/components/shared/busy-label";
import { routes } from "@/lib/routes";

const VARIANTS = {
  header: "h-9 rounded-lg px-3 text-muted hover:bg-white/8 hover:text-foreground",
  dialog: "min-h-11 w-full rounded-xl border border-border px-4 hover:border-accent",
} as const;

export function SignOutButton({ variant }: { variant: keyof typeof VARIANTS }) {
  const t = useTranslations("bridge");
  const locale = useLocale();
  const [isBusy, setIsBusy] = useState(false);

  const leave = async () => {
    setIsBusy(true);
    try {
      // Stays busy on success: the login page replaces this one.
      await signOut({ callbackUrl: routes.account.login(locale) });
    } catch {
      setIsBusy(false);
    }
  };

  return (
    <button
      type="button"
      data-leaves-page=""
      onClick={() => void leave()}
      disabled={isBusy}
      className={`inline-flex items-center justify-center gap-2 text-sm whitespace-nowrap ${VARIANTS[variant]}`}
    >
      <svg
        viewBox="0 0 24 24"
        width={18}
        height={18}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="shrink-0"
      >
        <path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9" />
      </svg>
      <BusyLabel isBusy={isBusy}>{t("signOut")}</BusyLabel>
    </button>
  );
}
