import { BridgeBackLink } from "@/components/bridge/bridge-back-link";
import { CreateGameForm } from "@/components/bridge/create-game-form";
import { auth } from "@/lib/auth";
import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { routes } from "@/lib/routes";
type Props = {
  params: Promise<{ locale: string }>;
};

export default async function NewGamePage({ params }: Props) {
  const { locale } = await params;
  const session = await auth();
  const t = await getTranslations("bridge");

  if (!session?.user?.id) {
    redirect(routes.account.login(locale));
  }

  return (
    <main className="mx-auto flex min-h-page max-w-lg flex-col gap-6 px-4 pb-8">
      <header className="space-y-2">
        <BridgeBackLink
          href={routes.chronicles.bridge(locale)}
          label={t("backToDashboard")}
        />
        <h1 className="font-display text-3xl leading-tight">{t("createGame")}</h1>
      </header>
      <CreateGameForm />
    </main>
  );
}
