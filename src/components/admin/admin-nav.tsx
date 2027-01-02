"use client";

import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { BusyLabel } from "@/components/shared/busy-label";
import { LinkLabel } from "@/components/shared/link-label";
import { usePendingRouter } from "@/hooks/use-pending-router";
import { routes } from "@/lib/routes";
import { sendJson } from "@/lib/send-json";

const SECTIONS = ["overview", "hosts", "games", "requests"] as const;

const itemClass =
  "flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-4 text-sm whitespace-nowrap";

export function AdminNav({ pendingCount }: { pendingCount: number }) {
  const t = useTranslations("admin");
  const locale = useLocale();
  const pathname = usePathname();
  const router = usePendingRouter();
  const [isSending, setIsSending] = useState(false);
  const isBusy = isSending || router.isPending;

  const signOut = async () => {
    setIsSending(true);
    await sendJson("/api/admin/session", "DELETE");
    setIsSending(false);
    router.replace(routes.admin.login(locale));
    router.refresh();
  };

  return (
    <nav
      aria-label={t("menu")}
      className="flex flex-wrap gap-1 md:flex-col md:self-start md:rounded-2xl md:border md:border-border md:bg-card md:p-3"
    >
      {SECTIONS.map((section) => {
        const href = routes.admin[section](locale);
        const isCurrent =
          section === "overview" ? pathname === href : pathname.startsWith(href);
        return (
          <Link
            key={section}
            href={href}
            aria-current={isCurrent ? "page" : undefined}
            className={`${itemClass} ${
              isCurrent
                ? "bg-accent font-semibold text-background"
                : "text-muted hover:text-foreground"
            }`}
          >
            <LinkLabel>{t(`nav.${section}`)}</LinkLabel>
            {section === "requests" && pendingCount > 0 ? (
              <span className="rounded-full bg-red-900 px-2 py-0.5 text-xs font-semibold text-white">
                {pendingCount}
              </span>
            ) : null}
          </Link>
        );
      })}
      <button
        type="button"
        onClick={signOut}
        disabled={isBusy}
        className={`${itemClass} text-muted hover:text-foreground`}
      >
        <BusyLabel isBusy={isBusy}>{t("signOut")}</BusyLabel>
      </button>
    </nav>
  );
}
