import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { PublicGameActions } from "@/components/admin/public-game-actions";
import { actionButtonClass } from "@/components/bridge/action-button-styles";
import { pickGameCover } from "@/ecosystems/living-chronicles/lib/game-cover";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import { routes } from "@/lib/routes";
import type { AdminPublicGame } from "@/server/admin/public-games";

export async function PublicGameCard({ game }: { game: AdminPublicGame }) {
  const t = await getTranslations("admin.games");
  const locale = await getLocale();
  const format = await getFormatter();

  return (
    <li className="overflow-hidden rounded-2xl border border-border bg-card sm:flex">
      {/* Game pictures come from storage, already sized for the web. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={pickGameCover(game)}
        alt=""
        width={1200}
        height={800}
        loading="lazy"
        decoding="async"
        className="h-40 w-full object-cover sm:h-auto sm:w-48 sm:shrink-0"
      />
      <div className="min-w-0 flex-1 space-y-3 p-5">
        <div className="space-y-1">
          <h2 className="font-display text-xl leading-tight break-words">
            {pickLocalizedGameText(locale, game.titleRu, game.titleEn)}
          </h2>
          <p className="text-sm break-words">
            {t("author", {
              name: game.host
                ? `${game.host.displayName ?? game.host.username} (${game.host.username})`
                : t("unknownAuthor"),
            })}
          </p>
          <p className="text-xs text-muted">
            {[
              t("published", {
                date: format.dateTime(game.createdAt, { dateStyle: "medium" }),
              }),
              t("scenes", { count: game._count.scenes }),
              t("rooms", { count: game._count.liveSessions }),
            ].join(" · ")}
          </p>
        </div>
        <p className="line-clamp-3 text-sm text-muted">
          {pickLocalizedGameText(locale, game.descriptionRu, game.descriptionEn)}
        </p>
        <div className="grid items-start gap-2 min-[400px]:grid-cols-3">
          <Link
            href={routes.admin.game(locale, game.id)}
            className={actionButtonClass}
          >
            {t("open")}
          </Link>
          <PublicGameActions game={game} />
        </div>
      </div>
    </li>
  );
}
