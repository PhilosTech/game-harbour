import { LinkLabel } from "@/components/shared/link-label";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ActiveSessions } from "@/components/bridge/active-sessions";
import { ArchivedGames } from "@/components/bridge/archived-games";
import { DuplicateGameButton } from "@/components/bridge/duplicate-game-button";
import { GameCard } from "@/components/bridge/game-card";
import { GameSection } from "@/components/bridge/game-section";
import { OwnGameActions } from "@/components/bridge/own-game-actions";
import { FieldStatus } from "@/components/shared/field-status";
import { PageBackdrop } from "@/components/shared/page-backdrop";
import { auth } from "@/lib/auth";
import { readGameListViews, type SearchParams } from "@/lib/game-list";
import { routes } from "@/lib/routes";
import { getHostRecovery } from "@/server/host-recovery";
import { getHostArchivedGames } from "@/server/game-lifecycle";
import { listHostGames, listPublicGames } from "@/server/game-lists";
import { getHostActiveLiveSessions } from "@/server/sessions";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<SearchParams>;
};

export default async function BridgePage({ params, searchParams }: Props) {
  const { locale } = await params;
  const views = readGameListViews(await searchParams);
  const session = await auth();
  const t = await getTranslations("bridge");

  if (!session?.user?.id) {
    redirect(routes.account.login(locale));
  }

  const hostId = session.user.id;
  const [myGames, archivedGames, publicGames, activeSessions, recovery] =
    await Promise.all([
      listHostGames(hostId, views.my, locale),
      getHostArchivedGames(hostId),
      listPublicGames(views.community, locale),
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
            <LinkLabel>{t("createGame")}</LinkLabel>
          </Link>
        </div>
        {recovery.recoveryWord ? null : (
          <div className="max-w-lg">
            <FieldStatus tone="warning">{t("recoveryWordMissing")}</FieldStatus>
          </div>
        )}
      </header>

      <ActiveSessions sessions={activeSessions} />

      <GameSection
        listKey="my"
        list={myGames}
        views={views}
        title={t("myGames")}
        hint={t("myGamesHint")}
        emptyText={t("noGamesYet")}
        filteredOutText={t("list.filteredOut")}
        footer={<ArchivedGames games={archivedGames} />}
      >
        {myGames.games.map((game) => (
          <GameCard
            key={game.id}
            game={game}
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
        listKey="community"
        list={publicGames}
        views={views}
        title={t("publicGames")}
        hint={t("publicGamesHint")}
        emptyText={t("noPublicGames")}
        filteredOutText={t("list.filteredOut")}
      >
        {publicGames.games.map((game) => (
          <GameCard
            key={game.id}
            game={game}
            badge={
              game.hostId === hostId
                ? t("sharedByYou")
                : t("sharedBy", {
                    name:
                      game.host?.displayName ??
                      game.host?.username ??
                      t("unknownHost"),
                  })
            }
            activeSessionId={activeSessionIds.get(game.id)}
          >
            {game.hostId === hostId ? (
              <OwnGameActions
                game={game}
                hasActiveSession={activeSessionIds.has(game.id)}
              />
            ) : (
              <DuplicateGameButton gameId={game.id} />
            )}
          </GameCard>
        ))}
      </GameSection>
    </main>
  );
}
