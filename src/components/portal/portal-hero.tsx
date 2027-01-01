import { getTranslations } from "next-intl/server";
import Image from "next/image";

export async function PortalHero() {
  const t = await getTranslations("portal");

  return (
    <>
      {/* Positioned against the page, not the hero, so the picture also sits behind the shared header. */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-[calc(env(safe-area-inset-top)+1.5rem)] -z-10 h-[29rem] overflow-hidden mask-[linear-gradient(to_bottom,transparent,black_14%,black_62%,transparent)] md:top-0 md:h-[38rem] lg:h-[31rem] md:mask-[linear-gradient(to_bottom,black_70%,transparent)]"
      >
        {/* Capped on wide screens so the lighthouse and the ships fit above the cards. */}
        <div className="absolute inset-y-0 right-0 w-full lg:max-w-[66rem] lg:mask-[linear-gradient(to_right,transparent,black_35%)]">
          <Image
            src="/images/portal/harbour.webp"
            alt=""
            fill
            priority
            sizes="(min-width: 1024px) 66rem, (min-width: 768px) 100vw, 180vw"
            className="object-cover object-[84%_0] md:object-[70%_28%] lg:object-[100%_14%]"
          />
        </div>
        <div className="absolute inset-0 hidden bg-linear-to-r from-background/90 via-background/50 via-40% to-transparent to-65% md:block" />
      </div>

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
