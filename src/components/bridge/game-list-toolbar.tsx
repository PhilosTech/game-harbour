import { LinkLabel } from "@/components/shared/link-label";
import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { GameSortSelect } from "@/components/bridge/game-sort-select";
import {
  GAME_FILTERS,
  GAME_SORTS,
  gameListQuery,
  type GameListKey,
  type GameListView,
  type GameListViews,
} from "@/lib/game-list";
import { routes } from "@/lib/routes";

type GameListToolbarProps = {
  listKey: GameListKey;
  views: GameListViews;
};

export async function GameListToolbar({ listKey, views }: GameListToolbarProps) {
  const t = await getTranslations("bridge.list");
  const locale = await getLocale();
  const { sort, isReversed, filter } = views[listKey];
  const href = (change: Partial<GameListView>) =>
    routes.chronicles.bridge(locale, gameListQuery(views, listKey, { ...change, page: 1 }));
  const direction = t(`directions.${sort}.${isReversed ? "reversed" : "usual"}`);

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
      <nav
        aria-label={t("filterLabel")}
        className="flex rounded-xl border border-border bg-card/95 p-1 sm:inline-flex"
      >
        {GAME_FILTERS[listKey].map((item) => (
          <Link
            key={item}
            href={href({ filter: item })}
            scroll={false}
            aria-current={item === filter ? "true" : undefined}
            className={`inline-flex min-h-11 flex-1 items-center justify-center rounded-lg px-3 text-sm whitespace-nowrap ${
              item === filter ? "bg-white/10 font-medium text-foreground" : "text-muted hover:text-foreground"
            }`}
          >
            <LinkLabel>{t(`filters.${item}`)}</LinkLabel>
          </Link>
        ))}
      </nav>
      <div className="flex flex-wrap items-center gap-2">
        <GameSortSelect
          label={t("sortLabel")}
          value={sort}
          options={GAME_SORTS.map((item) => ({
            value: item,
            label: t(`sorts.${item}`),
            href: href({ sort: item, isReversed: false }),
          }))}
        />
        <Link
          href={href({ isReversed: !isReversed })}
          scroll={false}
          title={t("reverse")}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-card/95 px-3 text-sm hover:border-accent"
        >
          <svg
            viewBox="0 0 24 24"
            width={18}
            height={18}
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className={`shrink-0 text-accent ${isReversed ? "rotate-180" : ""}`}
          >
            <path d="M12 5v14M6 13l6 6 6-6" />
          </svg>
          <LinkLabel>{direction}</LinkLabel>
          <span className="sr-only">. {t("reverse")}</span>
        </Link>
      </div>
    </div>
  );
}
