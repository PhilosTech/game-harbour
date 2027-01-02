import { LinkLabel } from "@/components/shared/link-label";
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

const arrowClass = "inline-flex h-11 w-11 items-center justify-center rounded-xl border border-border";

/** Shown for a single page too, with both arrows inactive. */
export async function GameListPages({ listKey, views, page, pageCount, anchor }: GameListPagesProps) {
  const t = await getTranslations("bridge.list");
  const locale = await getLocale();

  const arrow = (target: number, label: string, path: string) => {
    const icon = (
      <svg
        viewBox="0 0 24 24"
        width={20}
        height={20}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d={path} />
      </svg>
    );
    if (target < 1 || target > pageCount) {
      return (
        <span role="link" aria-disabled="true" aria-label={label} className={`${arrowClass} opacity-35`}>
          {icon}
        </span>
      );
    }
    const query = gameListQuery(views, listKey, { page: target });
    return (
      <Link
        href={`${routes.chronicles.bridge(locale, query)}#${anchor}`}
        aria-label={label}
        className={`${arrowClass} hover:border-accent hover:text-accent`}
      >
        <LinkLabel>{icon}</LinkLabel>
      </Link>
    );
  };

  return (
    <nav aria-label={t("pagesLabel")} className="flex items-center justify-center gap-4">
      {arrow(page - 1, t("previousPage"), "M15 5l-7 7 7 7")}
      <span className={`text-sm ${pageCount === 1 ? "text-muted" : ""}`}>
        {t("pageOf", { page, pageCount })}
      </span>
      {arrow(page + 1, t("nextPage"), "M9 5l7 7-7 7")}
    </nav>
  );
}
