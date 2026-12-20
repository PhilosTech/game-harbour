import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { EcosystemCrumb } from "@/components/shared/ecosystem-crumb";
import { LocaleSwitcher } from "@/components/shared/locale-switcher";
import { routes } from "@/lib/routes";

type AppLocaleBarProps = {
  locale: string;
};

export async function AppLocaleBar({ locale }: AppLocaleBarProps) {
  const t = await getTranslations("common");

  return (
    <div className="flex items-center justify-between gap-2 px-4 pb-4 pt-[max(0.75rem,env(safe-area-inset-top))]">
      <nav
        aria-label={t("breadcrumbs")}
        className="flex min-w-0 items-center gap-1.5 sm:gap-2"
      >
        <Link
          href={routes.home(locale)}
          className="inline-flex min-h-11 shrink-0 items-center text-xs font-medium uppercase tracking-[0.15em] text-accent sm:text-sm sm:tracking-[0.2em]"
        >
          {t("appName")}
        </Link>
        <EcosystemCrumb />
      </nav>
      <LocaleSwitcher />
    </div>
  );
}
