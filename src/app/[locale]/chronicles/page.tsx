import { getTranslations } from "next-intl/server";
import { HostEntryCard } from "@/ecosystems/living-chronicles/components/landing/host-entry-card";
import { PlayerEntryCard } from "@/ecosystems/living-chronicles/components/landing/player-entry-card";

type Props = {
  params: Promise<{ locale: string }>;
};

export default async function ChroniclesLandingPage({ params }: Props) {
  const { locale } = await params;
  const t = await getTranslations("chronicles");

  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col gap-8 px-4 pb-[max(2rem,env(safe-area-inset-bottom))]">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold leading-tight">{t("name")}</h1>
        <p className="text-sm leading-relaxed text-muted">{t("description")}</p>
      </header>

      <PlayerEntryCard />
      <HostEntryCard locale={locale} />
    </main>
  );
}
