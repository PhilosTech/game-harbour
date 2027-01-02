import { getTranslations } from "next-intl/server";
import Link from "next/link";
import type { ReactNode } from "react";
import { EcosystemCrumb } from "@/components/shared/ecosystem-crumb";
import { HarbourMark } from "@/components/shared/harbour-mark";
import { LocaleSwitcher } from "@/components/shared/locale-switcher";
import { StickyHeader } from "@/components/shared/sticky-header";
import { routes } from "@/lib/routes";

type AppLocaleBarProps = {
  locale: string;
  /** Buttons of the current page, from the @headerActions slot. */
  actions: ReactNode;
};

export async function AppLocaleBar({ locale, actions }: AppLocaleBarProps) {
  const t = await getTranslations("common");

  return (
    <StickyHeader>
      <nav
        aria-label={t("breadcrumbs")}
        className="group flex min-w-0 items-center gap-2"
      >
        <Link
          href={routes.home(locale)}
          aria-label={t("appName")}
          className="inline-flex min-h-11 min-w-11 shrink-0 items-center gap-2 text-accent hover:text-accent-hover"
        >
          <HarbourMark className="h-8 w-8 shrink-0 sm:h-9 sm:w-9" />
          {/* On phones the crumb needs the room, so only the mark stays. */}
          <span className="font-display text-lg leading-none group-has-data-crumb:max-sm:hidden max-[359px]:hidden sm:text-xl">
            {t("appName")}
          </span>
        </Link>
        <EcosystemCrumb />
      </nav>
      <div className="flex shrink-0 items-center gap-2">
        {actions}
        <LocaleSwitcher />
      </div>
    </StickyHeader>
  );
}
