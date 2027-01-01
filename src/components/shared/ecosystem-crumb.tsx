"use client";

import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ecosystems } from "@/ecosystems/registry";

function isWithinRoute(pathname: string, route: string) {
  return pathname === route || pathname.startsWith(`${route}/`);
}

export function EcosystemCrumb() {
  const pathname = usePathname();
  const locale = useLocale();
  const t = useTranslations();

  const current = ecosystems.find((ecosystem) =>
    isWithinRoute(pathname, ecosystem.route(locale)),
  );

  if (!current) {
    return null;
  }

  return (
    <>
      <span aria-hidden="true" className="text-muted">
        /
      </span>
      <Link
        data-crumb
        href={current.route(locale)}
        className="inline-flex min-h-11 min-w-0 items-center text-xs text-muted sm:text-sm hover:text-foreground"
      >
        <span className="truncate">{t(current.nameKey)}</span>
      </Link>
    </>
  );
}
