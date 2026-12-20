import { getTranslations } from "next-intl/server";
import { EcosystemCard } from "@/components/portal/ecosystem-card";
import { ecosystems } from "@/ecosystems/registry";

type Props = {
  params: Promise<{ locale: string }>;
};

export default async function PortalPage({ params }: Props) {
  const { locale } = await params;
  const t = await getTranslations("portal");

  return (
    <main className="mx-auto flex min-h-dvh max-w-5xl flex-col gap-8 px-4 pb-[max(2rem,env(safe-area-inset-bottom))]">
      <header className="max-w-lg space-y-2">
        <h1 className="text-3xl font-bold leading-tight">{t("heroTitle")}</h1>
        <p className="text-sm leading-relaxed text-muted">{t("tagline")}</p>
      </header>

      <section aria-label={t("ecosystemsLabel")}>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ecosystems.map((ecosystem) => (
            <li key={ecosystem.slug} className="flex">
              <EcosystemCard ecosystem={ecosystem} locale={locale} />
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
