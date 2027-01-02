import { LinkLabel } from "@/components/shared/link-label";
import { getTranslations } from "next-intl/server";
import Image from "next/image";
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
      className={`group relative flex w-full flex-col overflow-hidden rounded-2xl border ${
        isActive ? "border-accent/30 bg-card transition-colors hover:border-accent" : "border-border bg-card/60"
      }`}
    >
      <div className="relative h-44 md:h-52 lg:h-60">
        <Image
          src={ecosystem.cover}
          alt=""
          fill
          sizes="(min-width: 768px) 38rem, 100vw"
          className="object-cover"
        />
      </div>
      <div className="flex flex-1 flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between">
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
              <h3 className="font-display text-xl leading-tight">{name}</h3>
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
            className="mt-auto inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-accent px-5 text-sm font-semibold text-background after:absolute after:inset-0 after:rounded-2xl group-hover:bg-accent-hover sm:self-start lg:mt-0 lg:shrink-0 lg:self-center"
          >
            <LinkLabel>
              {t("portal.enter")}
              <span className="sr-only">: {name}</span>
              <svg
                viewBox="0 0 24 24"
                width={18}
                height={18}
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
              >
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </LinkLabel>
          </Link>
        ) : (
          <span
            aria-disabled="true"
            className="mt-auto inline-flex min-h-11 cursor-not-allowed items-center justify-center rounded-xl border border-border px-5 text-sm text-muted opacity-60"
          >
            {t("portal.enter")}
          </span>
        )}
      </div>
    </article>
  );
}
