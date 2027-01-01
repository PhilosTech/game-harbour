import { getLocale, getTranslations } from "next-intl/server";
import { GameActionButton } from "@/components/bridge/game-action-button";
import { countSceneImages } from "@/ecosystems/living-chronicles/lib/editor-rows";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import type { getHostArchivedGames } from "@/server/game-lifecycle";

type ArchivedGamesProps = {
  games: Awaited<ReturnType<typeof getHostArchivedGames>>;
};

export async function ArchivedGames({ games }: ArchivedGamesProps) {
  const t = await getTranslations("bridge");
  const locale = await getLocale();
  if (games.length === 0) return null;

  return (
    <details className="rounded-2xl border border-border bg-card/50 p-5">
      <summary className="min-h-11 cursor-pointer font-display text-xl">
        {t("archive")} ({games.length})
      </summary>
      <p className="mb-4 text-sm text-muted">{t("archiveHint")}</p>
      <ul className="grid gap-3">
        {games.map((game) => {
          const title = pickLocalizedGameText(locale, game.titleRu, game.titleEn);
          return (
            <li
              key={game.id}
              className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <h3 className="font-medium">{title}</h3>
              <div className="grid gap-2 min-[400px]:grid-cols-2">
                <GameActionButton path={`/api/games/${game.id}/archive`} method="DELETE" label={t("restoreGame")} icon="restore" />
                <GameActionButton
                  path={`/api/games/${game.id}`}
                  method="DELETE"
                  label={t("deleteGame")}
                  icon="delete"
                  confirmText={t("deleteGameConfirm", {
                    title,
                    scenes: game._count.scenes,
                    images: game.scenes.reduce((sum, scene) => sum + countSceneImages(scene), 0),
                    sessions: game._count.liveSessions,
                  })}
                  isDanger
                />
              </div>
            </li>
          );
        })}
      </ul>
    </details>
  );
}
