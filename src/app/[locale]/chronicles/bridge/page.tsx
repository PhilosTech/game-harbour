import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { AccountButton } from "@/components/bridge/account-button";
import {
  actionButtonClass,
  actionGridClass,
  primaryActionButtonClass,
} from "@/components/bridge/action-button-styles";
import { ActionIcon } from "@/components/bridge/action-icon";
import { ArchivedGames } from "@/components/bridge/archived-games";
import { DuplicateGameButton } from "@/components/bridge/duplicate-game-button";
import { GameActionButton } from "@/components/bridge/game-action-button";
import { PublishGameButton } from "@/components/bridge/publish-game-button";
import { ReturnToSessionLink } from "@/components/bridge/return-to-session-link";
import { RoomCodeCopy } from "@/components/bridge/room-code-copy";
import { SignOutButton } from "@/components/bridge/sign-out-button";
import { StartSessionButton } from "@/components/bridge/start-session-button";
import { GameFacts } from "@/ecosystems/living-chronicles/components/game-facts";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import { auth } from "@/lib/auth";
import { getHostArchivedGames } from "@/server/game-lifecycle";
import { getCommunityGames, getHostOwnGames } from "@/server/games";
import { getHostActiveLiveSessions } from "@/server/sessions";
import { redirect } from "next/navigation";
import { routes } from "@/lib/routes";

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

  const [myGames, archivedGames, communityGames, activeLiveSessions] = await Promise.all([
    getHostOwnGames(session.user.id),
    getHostArchivedGames(session.user.id),
    getCommunityGames(session.user.id),
    getHostActiveLiveSessions(session.user.id),
  ]);

  const activeSessionByGameId = new Map(
    activeLiveSessions.map((liveSession) => [liveSession.gameId, liveSession]),
  );

  const hostLabel =
    session.user.name ?? session.user.username ?? t("defaultHostName");

  return (
    <main className="mx-auto flex min-h-page max-w-5xl flex-col gap-8 px-4 pb-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-accent">
            {t("title")}
          </p>
          <h1 className="text-3xl font-bold">
            {t("dashboardTitle", { name: hostLabel })}
          </h1>
          <p className="text-muted">{t("subtitle")}</p>
        </div>
        <div className="flex items-start gap-2">
          <AccountButton username={session.user.username ?? hostLabel} />
          <SignOutButton />
        </div>
      </header>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Link
          href={routes.chronicles.newGame(locale)}
          className="inline-flex min-h-11 items-center justify-center rounded-xl bg-accent px-5 text-sm font-semibold text-background hover:bg-accent-hover"
        >
          {t("createGame")}
        </Link>
      </div>

      {activeLiveSessions.length > 0 ? (
        <section className="space-y-4 rounded-2xl border border-accent/40 bg-accent/5 p-5">
          <h2 className="text-lg font-semibold">{t("activeSessions")}</h2>
          <p className="text-sm text-muted">{t("activeSessionsHint")}</p>
          <ul className="space-y-3">
            {activeLiveSessions.map((liveSession) => (
              <li
                key={liveSession.id}
                className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1">
                  <p className="font-medium">
                    {pickLocalizedGameText(
                      locale,
                      liveSession.game.titleRu,
                      liveSession.game.titleEn,
                    )}
                  </p>
                  <RoomCodeCopy
                    roomCode={liveSession.roomCode}
                    label={t("roomCodeLabel")}
                  />
                  <p className="text-sm text-muted">
                    {liveSession.phase === "ACTIVE"
                      ? t("sessionPhaseActive")
                      : t("sessionPhaseLobby")}
                    {" · "}
                    {t("sessionPlayerCount", {
                      count: liveSession._count.players,
                    })}
                  </p>
                </div>
                <ReturnToSessionLink
                  href={routes.chronicles.session(locale, liveSession.id)}
                  label={t("returnToSession")}
                />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">{t("myGames")}</h2>
        <p className="text-sm text-muted">{t("myGamesHint")}</p>
        {myGames.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border p-5 text-sm text-muted">
            {t("noGamesYet")}
          </p>
        ) : (
          <ul className="grid gap-4">
            {myGames.map((game) => (
              <li
                key={game.id}
                className="rounded-2xl border border-border bg-card p-5"
              >
                <div>
                  <div>
                    <h3 className="text-lg font-semibold">
                      {pickLocalizedGameText(
                        locale,
                        game.titleRu,
                        game.titleEn,
                      )}
                    </h3>
                    <p className="text-sm text-muted">
                      {pickLocalizedGameText(
                        locale,
                        game.descriptionRu,
                        game.descriptionEn,
                      )}
                    </p>
                    <p className="mt-1 text-xs text-muted">
                                            {game.visibility === "PUBLIC"
                        ? t("visibilityPublic")
                        : t("visibilityPrivate")}
                    </p>
                    <GameFacts game={game} />
                  </div>
                  <div className={actionGridClass}>
                    {activeSessionByGameId.get(game.id) ? (
                      <ReturnToSessionLink
                        href={routes.chronicles.session(
                          locale,
                          activeSessionByGameId.get(game.id)!.id,
                        )}
                        label={t("returnToSession")}
                        className={primaryActionButtonClass}
                      />
                    ) : (
                      <StartSessionButton
                        gameId={game.id}
                        sceneCount={game._count.scenes}
                      />
                    )}
                    {game.visibility === "PRIVATE" ? (
                      <Link
                        href={routes.chronicles.editGame(locale, game.id)}
                        className={actionButtonClass}
                      >
                        <ActionIcon name="edit" />
                        {t("edit")}
                      </Link>
                    ) : null}
                    <DuplicateGameButton gameId={game.id} />
                    {game.visibility === "PRIVATE" ? (
                      <PublishGameButton
                        gameId={game.id}
                        sceneCount={game._count.scenes}
                      />
                    ) : null}
                    {activeSessionByGameId.has(game.id) ? null : game.visibility === "PUBLIC" ? (
                      <GameActionButton
                        path={`/api/games/${game.id}`}
                        method="DELETE"
                        label={t("deletePublicGame")}
                        icon="delete"
                        confirmText={t("deletePublicGameConfirm", {
                          title: pickLocalizedGameText(locale, game.titleRu, game.titleEn),
                          sessions: game._count.liveSessions,
                        })}
                        isDanger
                      />
                    ) : (
                      <GameActionButton
                        path={`/api/games/${game.id}/archive`}
                        method="POST"
                        label={t("archiveGame")}
                        icon="archive"
                      />
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
        <ArchivedGames games={archivedGames} />
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">{t("communityGames")}</h2>
        <p className="text-sm text-muted">{t("communityGamesHint")}</p>
        {communityGames.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border p-5 text-sm text-muted">
            {t("noCommunityGames")}
          </p>
        ) : (
          <ul className="grid gap-4">
            {communityGames.map((game) => {
              const authorLabel =
                game.host?.displayName ??
                game.host?.username ??
                t("unknownHost");

              return (
                <li
                  key={game.id}
                  className="rounded-2xl border border-border bg-card p-5"
                >
                  <div>
                    <div>
                      <h3 className="text-lg font-semibold">
                        {pickLocalizedGameText(
                          locale,
                          game.titleRu,
                          game.titleEn,
                        )}
                      </h3>
                      <p className="text-sm text-muted">
                        {pickLocalizedGameText(
                          locale,
                          game.descriptionRu,
                          game.descriptionEn,
                        )}
                      </p>
                      <p className="mt-1 text-xs text-muted">
                                                {t("sharedBy", { name: authorLabel })}
                      </p>
                                              <GameFacts game={game} />
                    </div>
                    <div className={actionGridClass}>
                      {activeSessionByGameId.get(game.id) ? (
                        <ReturnToSessionLink
                          href={routes.chronicles.session(
                            locale,
                            activeSessionByGameId.get(game.id)!.id,
                          )}
                          label={t("returnToSession")}
                          className={primaryActionButtonClass}
                        />
                      ) : (
                        <StartSessionButton
                          gameId={game.id}
                          sceneCount={game._count.scenes}
                        />
                      )}
                      <DuplicateGameButton gameId={game.id} />
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
  );
}
