import { BridgeBackLink } from "@/components/bridge/bridge-back-link";
import { GameStages } from "@/ecosystems/living-chronicles/components/stages/game-stages";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import { auth } from "@/lib/auth";
import { GameError, getEditableHostGame } from "@/server/games";
import { getTranslations } from "next-intl/server";
import { notFound, redirect } from "next/navigation";
import { routes } from "@/lib/routes";

type Props = {
  params: Promise<{ locale: string; gameId: string }>;
};

export default async function EditGamePage({ params }: Props) {
  const { locale, gameId } = await params;
  const session = await auth();
  const t = await getTranslations("bridge");

  if (!session?.user?.id) {
    redirect(routes.account.login(locale));
  }

  let game;

  try {
    game = await getEditableHostGame(session.user.id, gameId);
  } catch (error) {
    if (error instanceof GameError && ["NOT_EDITABLE", "ARCHIVED"].includes(error.code)) {
      redirect(routes.chronicles.bridge(locale));
    }
    notFound();
  }

  const title = pickLocalizedGameText(locale, game.titleRu, game.titleEn);

  return (
    <main className="mx-auto flex min-h-page max-w-3xl flex-col gap-6 px-4 pb-8">
      <header className="space-y-2">
        <BridgeBackLink
          href={routes.chronicles.bridge(locale)}
          label={t("backToDashboard")}
        />
        <p className="text-sm text-muted">{t("editGame")}</p>
        <h1 className="font-display break-words text-3xl leading-tight text-accent">{title}</h1>
      </header>

      <GameStages game={game} />
    </main>
  );
}
