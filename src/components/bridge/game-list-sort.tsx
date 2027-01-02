import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { GAME_SORTS, gameListQuery, type GameListKey, type GameListViews } from "@/lib/game-list";
import { routes } from "@/lib/routes";

type GameListSortProps = {
  listKey: GameListKey;
  views: GameListViews;
};

export async function GameListSort({ listKey, views }: GameListSortProps) {
  const t = await getTranslations("bridge");
  const locale = await getLocale();

  return (
    <nav aria-label={t("sortLabel")} className="flex flex-wrap gap-2">
      {GAME_SORTS.map((sort) => {
        const isCurrent = views[listKey].sort === sort;
        return (
          <Link
            key={sort}
            href={routes.chronicles.bridge(locale, gameListQuery(views, listKey, { sort, page: 1 }))}
            scroll={false}
            aria-current={isCurrent ? "true" : undefined}
            className={`inline-flex min-h-11 items-center rounded-xl border px-3 text-sm ${
              isCurrent
                ? "border-accent text-accent"
                : "border-border text-muted hover:border-accent hover:text-foreground"
            }`}
          >
            {t(`sort.${sort}`)}
          </Link>
        );
      })}
    </nav>
  );
}
