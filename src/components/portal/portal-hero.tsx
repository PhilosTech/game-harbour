import { getTranslations } from "next-intl/server";
import { PageBackdrop } from "@/components/shared/page-backdrop";

export async function PortalHero() {
  const t = await getTranslations("portal");

  return (
    <>
      <PageBackdrop src="/images/portal/harbour.webp" />

      <header className="space-y-4 pt-[19rem] md:flex md:min-h-[27rem] md:flex-col md:justify-center md:pt-0 md:pb-10 lg:min-h-0 lg:justify-start lg:pt-11 lg:pb-0">
        <h1 className="font-display max-w-2xl text-[clamp(1.75rem,8.5vw,2.25rem)] leading-tight text-balance md:text-5xl lg:text-[3.375rem]">
          {t("heroTitle")}
        </h1>
        <p className="max-w-lg leading-relaxed text-foreground/85 md:text-lg">
          {t("tagline")}
        </p>
      </header>
    </>
  );
}
