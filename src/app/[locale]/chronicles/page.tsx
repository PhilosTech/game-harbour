import { getTranslations } from "next-intl/server";
import { PageBackdrop } from "@/components/shared/page-backdrop";
import { HostEntryCard } from "@/ecosystems/living-chronicles/components/landing/host-entry-card";
import { HowItWorks } from "@/ecosystems/living-chronicles/components/landing/how-it-works";
import { PlayerEntryCard } from "@/ecosystems/living-chronicles/components/landing/player-entry-card";

type Props = {
  params: Promise<{ locale: string }>;
};

export default async function ChroniclesLandingPage({ params }: Props) {
  const { locale } = await params;
  const t = await getTranslations("chronicles");

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 pb-[calc(env(safe-area-inset-bottom)+2rem)] md:space-y-14">
      <PageBackdrop
        src="/images/portal/living-chronicles.webp"
        heightClassName="h-[19rem] md:h-[38rem] lg:h-[31rem]"
        positionClassName="object-center lg:object-bottom"
        widthClassName="lg:max-w-[50rem]"
      />
      <header className="max-w-lg space-y-3 pt-[13rem] md:pt-24 lg:pt-20">
        <h1 className="font-display text-4xl leading-tight md:text-5xl">
          {t("name")}
        </h1>
        <p className="leading-relaxed text-foreground/85 md:text-lg">
          {t("description")}
        </p>
      </header>
      <div className="grid items-start gap-4 md:grid-cols-[3fr_2fr]">
        <PlayerEntryCard />
        <HostEntryCard locale={locale} />
      </div>
      <HowItWorks />
    </main>
  );
}
