import { LinkLabel } from "@/components/shared/link-label";
import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { actionButtonClass } from "@/components/bridge/action-button-styles";
import { ActionIcon } from "@/components/bridge/action-icon";
import { DuplicateGameButton } from "@/components/bridge/duplicate-game-button";
import { GameActionButton } from "@/components/bridge/game-action-button";
import { PublishGameButton } from "@/components/bridge/publish-game-button";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import { routes } from "@/lib/routes";
import type { GameListItem } from "@/server/game-lists";

type OwnGameActionsProps = {
  game: GameListItem;
  hasActiveSession: boolean;
};

export async function OwnGameActions({
  game,
  hasActiveSession,
}: OwnGameActionsProps) {
  const t = await getTranslations("bridge");
  const locale = await getLocale();
  const isPrivate = game.visibility === "PRIVATE";

  return (
    <>
      {isPrivate ? (
        <Link
          href={routes.chronicles.editGame(locale, game.id)}
          className={actionButtonClass}
        >
          <ActionIcon name="edit" />
          <LinkLabel>{t("edit")}</LinkLabel>
        </Link>
      ) : null}
      <DuplicateGameButton gameId={game.id} />
      {isPrivate ? (
        <PublishGameButton gameId={game.id} sceneCount={game._count.scenes} />
      ) : null}
      {hasActiveSession ? null : isPrivate ? (
        <GameActionButton
          path={`/api/games/${game.id}/archive`}
          method="POST"
          label={t("archiveGame")}
          icon="archive"
        />
      ) : (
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
      )}
    </>
  );
}
