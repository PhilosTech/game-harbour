import { getLocale, getTranslations } from "next-intl/server";
import { GameActionButton } from "@/components/bridge/game-action-button";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";

type PublicGameActionsProps = {
  game: {
    id: string;
    titleRu: string;
    titleEn: string;
    _count: { liveSessions: number };
  };
};

export async function PublicGameActions({ game }: PublicGameActionsProps) {
  const t = await getTranslations("admin.games");
  const locale = await getLocale();
  const confirmValues = {
    title: pickLocalizedGameText(locale, game.titleRu, game.titleEn),
    rooms: game._count.liveSessions,
  };

  return (
    <>
      <GameActionButton
        path={`/api/admin/games/${game.id}/return`}
        method="POST"
        label={t("returnToAuthor")}
        icon="restore"
        confirmText={t("returnConfirm", confirmValues)}
      />
      <GameActionButton
        path={`/api/admin/games/${game.id}`}
        method="DELETE"
        label={t("delete")}
        icon="delete"
        confirmText={t("deleteConfirm", confirmValues)}
        isDanger
      />
    </>
  );
}
