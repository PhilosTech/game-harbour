import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { EcosystemCrumb } from "@/components/shared/ecosystem-crumb";
import { HarbourMark } from "@/components/shared/harbour-mark";
import { LocaleSwitcher } from "@/components/shared/locale-switcher";
import { routes } from "@/lib/routes";

type AppLocaleBarProps = {
  locale: string;
};

export async function AppLocaleBar({ locale }: AppLocaleBarProps) {
  const t = await getTranslations("common");

  return (
    <div className="flex items-center justify-between gap-2 px-4 pb-4 pt-[calc(env(safe-area-inset-top)+0.75rem)]">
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
          <span className="font-display text-lg leading-none group-has-data-crumb:max-sm:hidden sm:text-xl">
            {t("appName")}
          </span>
        </Link>
        <EcosystemCrumb />
      </nav>
      <LocaleSwitcher />
    </div>
  );
}
