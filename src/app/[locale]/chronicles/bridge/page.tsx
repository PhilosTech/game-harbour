import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AccountButton } from "@/components/bridge/account-button";
import { ActiveSessions } from "@/components/bridge/active-sessions";
import { ArchivedGames } from "@/components/bridge/archived-games";
import { DuplicateGameButton } from "@/components/bridge/duplicate-game-button";
import { GameCard } from "@/components/bridge/game-card";
import { GameSection } from "@/components/bridge/game-section";
import { OwnGameActions } from "@/components/bridge/own-game-actions";
import { SignOutButton } from "@/components/bridge/sign-out-button";
import { FieldStatus } from "@/components/shared/field-status";
import { PageBackdrop } from "@/components/shared/page-backdrop";
import { auth } from "@/lib/auth";
import { routes } from "@/lib/routes";
import { getHostRecovery } from "@/server/host-recovery";
import { getHostArchivedGames } from "@/server/game-lifecycle";
import { getCommunityGames, getHostOwnGames } from "@/server/games";
import { getHostActiveLiveSessions } from "@/server/sessions";

type Props = {
  params: Promise<{ locale: string }>;
};

export default async function BridgePage({ params }: Props) {
  const { locale } = await params;
  const session = await auth();
  const t = await getTranslations("bridge");

  if (!session?.user?.id) {
    redirect(routes.account.login(locale));
  }

  const hostId = session.user.id;
  const [myGames, archivedGames, communityGames, activeSessions, recovery] =
    await Promise.all([
      getHostOwnGames(hostId),
      getHostArchivedGames(hostId),
      getCommunityGames(hostId),
      getHostActiveLiveSessions(hostId),
      getHostRecovery(hostId),
    ]);

  const activeSessionIds = new Map(
    activeSessions.map(({ gameId, id }) => [gameId, id]),
  );
  const hostLabel =
    session.user.name ?? session.user.username ?? t("defaultHostName");

  return (
    <main className="mx-auto flex min-h-page max-w-5xl flex-col gap-12 px-4 pb-[calc(env(safe-area-inset-bottom)+2rem)]">
      <PageBackdrop
        src="/images/portal/harbour.webp"
        heightClassName="h-[16rem] md:h-[27rem]"
        widthClassName="lg:max-w-[46rem]"
      />
      <header className="space-y-5 pt-[9.5rem] md:pt-12">
        <div className="max-w-lg space-y-2">
          <p className="text-sm font-medium text-accent">{t("title")}</p>
          <h1 className="font-display text-4xl leading-tight break-words md:text-5xl">
            {t("dashboardTitle", { name: hostLabel })}
          </h1>
          <p className="text-foreground/85 md:text-lg">{t("subtitle")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href={routes.chronicles.newGame(locale)}
            className="inline-flex min-h-12 flex-1 items-center justify-center rounded-xl bg-accent px-4 whitespace-nowrap font-semibold text-background hover:bg-accent-hover sm:flex-none sm:px-6"
          >
            {t("createGame")}
          </Link>
          <AccountButton username={session.user.username ?? hostLabel} />
          <SignOutButton />
        </div>
        {recovery.recoveryWord ? null : (
          <div className="max-w-lg">
            <FieldStatus tone="warning">{t("recoveryWordMissing")}</FieldStatus>
          </div>
        )}
      </header>

      <ActiveSessions sessions={activeSessions} />

      <GameSection
        title={t("myGames")}
        hint={t("myGamesHint")}
        emptyText={myGames.length === 0 ? t("noGamesYet") : null}
        footer={<ArchivedGames games={archivedGames} />}
      >
        {myGames.map((game) => (
          <GameCard
            key={game.id}
            game={game}
            badge={
              game.visibility === "PUBLIC"
                ? t("visibilityPublic")
                : t("visibilityPrivate")
            }
            activeSessionId={activeSessionIds.get(game.id)}
          >
            <OwnGameActions
              game={game}
              hasActiveSession={activeSessionIds.has(game.id)}
            />
          </GameCard>
        ))}
      </GameSection>

      <GameSection
        title={t("communityGames")}
        hint={t("communityGamesHint")}
        emptyText={communityGames.length === 0 ? t("noCommunityGames") : null}
      >
        {communityGames.map((game) => (
          <GameCard
            key={game.id}
            game={game}
            badge={t("sharedBy", {
              name:
                game.host?.displayName ??
                game.host?.username ??
                t("unknownHost"),
            })}
            activeSessionId={activeSessionIds.get(game.id)}
          >
            <DuplicateGameButton gameId={game.id} />
          </GameCard>
        ))}
      </GameSection>
    </main>
  );
}
