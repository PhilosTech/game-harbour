import { getTranslations } from "next-intl/server";
import { HarbourMark } from "@/components/shared/harbour-mark";

export async function PortalFooter() {
  const t = await getTranslations();

  return (
    <footer className="fixed inset-x-0 bottom-0 z-10 border-t border-border bg-background">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 pt-2 pb-[calc(env(safe-area-inset-bottom)+0.5rem)] text-xs text-muted">
        <span className="inline-flex items-center gap-2 font-display text-sm text-accent">
          <HarbourMark className="h-5 w-5" />
          {t("common.appName")}
        </span>
        <span className="hidden sm:inline">{t("portal.footerTagline")}</span>
        <span>
          © {new Date().getFullYear()} {t("common.appName")}
        </span>
      </div>
    </footer>
  );
}
