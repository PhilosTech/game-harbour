import { getTranslations } from "next-intl/server";
import Link from "next/link";
import type { Ecosystem } from "@/ecosystems/registry";

type EcosystemCardProps = {
  ecosystem: Ecosystem;
  locale: string;
};

export async function EcosystemCard({ ecosystem, locale }: EcosystemCardProps) {
  const t = await getTranslations();
  const isActive = ecosystem.status === "active";
  const Icon = ecosystem.icon;
  const name = t(ecosystem.nameKey);

  return (
    <article
      className={`flex w-full flex-col gap-4 rounded-2xl border p-5 ${
        isActive ? "border-accent/30 bg-card" : "border-border bg-card/60"
      }`}
    >
      <div className="flex items-start gap-3">
        <span
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border ${
            isActive ? "text-accent" : "text-muted"
          }`}
        >
          <Icon className="h-6 w-6" />
        </span>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold leading-tight">{name}</h2>
            {!isActive && (
              <span className="rounded-full border border-border px-2 py-0.5 text-xs text-muted">
                {t("portal.comingSoon")}
              </span>
            )}
          </div>
          <p className="text-sm leading-relaxed text-muted">
            {t(ecosystem.descriptionKey)}
          </p>
        </div>
      </div>
      {isActive ? (
        <Link
          href={ecosystem.route(locale)}
          className="mt-auto inline-flex min-h-11 items-center justify-center rounded-xl bg-accent px-5 text-sm font-semibold text-background hover:bg-accent-hover"
        >
          {t("portal.enter")}
        </Link>
      ) : (
        <span
          aria-disabled="true"
          className="mt-auto inline-flex min-h-11 cursor-not-allowed items-center justify-center rounded-xl border border-border px-5 text-sm text-muted opacity-60"
        >
          {t("portal.enter")}
        </span>
      )}
    </article>
  );
}
