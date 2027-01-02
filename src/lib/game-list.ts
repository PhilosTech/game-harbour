import { pickLocalizedGameText } from "@/lib/game-content-i18n";

export const GAMES_PER_PAGE = 6;

export const GAME_SORTS = ["updated", "created", "title", "played"] as const;
export type GameSort = (typeof GAME_SORTS)[number];

export type GameListView = { sort: GameSort; page: number };

/** The two lists of the dashboard; the name is also the prefix of their URL parameters. */
export type GameListKey = "my" | "community";
export type GameListViews = Record<GameListKey, GameListView>;

export type SearchParams = Record<string, string | string[] | undefined>;

export type SortableGame = {
  id: string;
  titleRu: string;
  titleEn: string;
  createdAt: Date;
  updatedAt: Date;
  sessionCount: number;
};

const DEFAULT_VIEW: GameListView = { sort: "updated", page: 1 };
const LIST_KEYS = ["my", "community"] as const satisfies readonly GameListKey[];

const first = (value: string | string[] | undefined) => [value ?? ""].flat()[0] ?? "";

function readView(params: SearchParams, key: GameListKey): GameListView {
  const sort = first(params[`${key}Sort`]);
  const page = first(params[`${key}Page`]);
  return {
    sort: GAME_SORTS.find((item) => item === sort) ?? DEFAULT_VIEW.sort,
    page: /^[1-9]\d{0,5}$/.test(page) ? Number(page) : DEFAULT_VIEW.page,
  };
}

export function readGameListViews(params: SearchParams): GameListViews {
  return { my: readView(params, "my"), community: readView(params, "community") };
}

/** Query string with one list changed and the other kept; defaults are left out. */
export function gameListQuery(views: GameListViews, key: GameListKey, change: Partial<GameListView>): string {
  const next = { ...views, [key]: { ...views[key], ...change } };
  const params = new URLSearchParams();
  for (const item of LIST_KEYS) {
    const { sort, page } = next[item];
    if (sort !== DEFAULT_VIEW.sort) params.set(`${item}Sort`, sort);
    if (page !== DEFAULT_VIEW.page) params.set(`${item}Page`, String(page));
  }
  return params.toString();
}

export function sortGames<T extends SortableGame>(games: T[], sort: GameSort, locale: string): T[] {
  const collator = new Intl.Collator(locale, { numeric: true, sensitivity: "base" });
  const title = (game: T) => pickLocalizedGameText(locale, game.titleRu, game.titleEn);
  const byUpdated = (a: T, b: T) => b.updatedAt.getTime() - a.updatedAt.getTime() || a.id.localeCompare(b.id);
  const compare: Record<GameSort, (a: T, b: T) => number> = {
    updated: byUpdated,
    created: (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
    title: (a, b) => collator.compare(title(a), title(b)),
    played: (a, b) => b.sessionCount - a.sessionCount,
  };
  return [...games].sort((a, b) => compare[sort](a, b) || byUpdated(a, b));
}

/** A page past the end shows the last one: games may have been deleted since the link was made. */
export function pickGamePage<T>(items: T[], page: number) {
  const pageCount = Math.max(1, Math.ceil(items.length / GAMES_PER_PAGE));
  const current = Math.min(page, pageCount);
  const start = (current - 1) * GAMES_PER_PAGE;
  return { items: items.slice(start, start + GAMES_PER_PAGE), page: current, pageCount, total: items.length };
}
