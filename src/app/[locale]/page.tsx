import { getTranslations } from "next-intl/server";
import { ComingSoonCard } from "@/components/portal/coming-soon-card";
import { EcosystemCard } from "@/components/portal/ecosystem-card";
import { PortalFooter } from "@/components/portal/portal-footer";
import { PortalHero } from "@/components/portal/portal-hero";
import { ecosystems } from "@/ecosystems/registry";

type Props = {
  params: Promise<{ locale: string }>;
};

export default async function PortalPage({ params }: Props) {
  const { locale } = await params;
  const t = await getTranslations("portal");

  return (
    <>
      <main className="mx-auto max-w-5xl space-y-10 px-4 lg:space-y-20 pb-[calc(env(safe-area-inset-bottom)+5rem)]">
        <PortalHero />

        <section
          aria-labelledby="games-title"
          className="space-y-5"
        >
          <h2 id="games-title" className="font-display text-3xl">
            {t("ecosystemsLabel")}
          </h2>
          <ul className="grid gap-4 md:grid-cols-[3fr_2fr]">
            {ecosystems.map((ecosystem) => (
              <li key={ecosystem.slug} className="flex">
                <EcosystemCard ecosystem={ecosystem} locale={locale} />
              </li>
            ))}
            <li className="flex">
              <ComingSoonCard />
            </li>
          </ul>
        </section>
      </main>
      <PortalFooter />
    </>
  );
}
