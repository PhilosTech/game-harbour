import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { gameListQuery, type GameListKey, type GameListViews } from "@/lib/game-list";
import { routes } from "@/lib/routes";

type GameListPagesProps = {
  listKey: GameListKey;
  views: GameListViews;
  page: number;
  pageCount: number;
  /** Id of the section to scroll to. */
  anchor: string;
};

const itemClass = "inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border px-3 text-sm";

export async function GameListPages({ listKey, views, page, pageCount, anchor }: GameListPagesProps) {
  if (pageCount < 2) return null;
  const t = await getTranslations("bridge");
  const locale = await getLocale();
  const href = (target: number) =>
    `${routes.chronicles.bridge(locale, gameListQuery(views, listKey, { page: target }))}#${anchor}`;

  return (
    <nav aria-label={t("pagesLabel")} className="flex flex-wrap justify-center gap-2">
      {Array.from({ length: pageCount }, (_, index) => index + 1).map((number) => (
        <Link
          key={number}
          href={href(number)}
          aria-label={t("pageNumber", { number })}
          aria-current={number === page ? "page" : undefined}
          className={`${itemClass} ${
            number === page
              ? "border-accent bg-accent font-semibold text-background"
              : "border-border hover:border-accent"
          }`}
        >
          {number}
        </Link>
      ))}
    </nav>
  );
}
