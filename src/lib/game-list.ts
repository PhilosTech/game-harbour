import { pickLocalizedGameText } from "@/lib/game-content-i18n";

export const GAMES_PER_PAGE = 6;

export const GAME_SORTS = ["updated", "created", "title", "played"] as const;
export type GameSort = (typeof GAME_SORTS)[number];

/** The two lists of the dashboard; the name is also the prefix of their URL parameters. */
export type GameListKey = "my" | "community";

/** The first filter of each list shows everything. */
export const GAME_FILTERS = {
  my: ["all", "private", "public"],
  community: ["all", "ru", "en"],
} as const satisfies Record<GameListKey, readonly string[]>;
export type GameFilter = (typeof GAME_FILTERS)[GameListKey][number];

export type GameListView = {
  sort: GameSort;
  /** The opposite of the usual order: newest first, A to Z, most played first. */
  isReversed: boolean;
  filter: GameFilter;
  page: number;
};
export type GameListViews = Record<GameListKey, GameListView>;

export type SearchParams = Record<string, string | string[] | undefined>;

export type SortableGame = {
  id: string;
  titleRu: string;
  titleEn: string;
  visibility: "PRIVATE" | "PUBLIC";
  createdAt: Date;
  updatedAt: Date;
  sessionCount: number;
};

const DEFAULT_VIEW: GameListView = { sort: "updated", isReversed: false, filter: "all", page: 1 };
const LIST_KEYS = ["my", "community"] as const satisfies readonly GameListKey[];

const first = (value: string | string[] | undefined) => [value ?? ""].flat()[0] ?? "";

function readView(params: SearchParams, key: GameListKey): GameListView {
  const sort = first(params[`${key}Sort`]);
  const filter = first(params[`${key}Filter`]);
  const page = first(params[`${key}Page`]);
  return {
    sort: GAME_SORTS.find((item) => item === sort) ?? DEFAULT_VIEW.sort,
    isReversed: first(params[`${key}Reverse`]) === "1",
    filter: GAME_FILTERS[key].find((item) => item === filter) ?? DEFAULT_VIEW.filter,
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
    const { sort, isReversed, filter, page } = next[item];
    if (filter !== DEFAULT_VIEW.filter) params.set(`${item}Filter`, filter);
    if (sort !== DEFAULT_VIEW.sort) params.set(`${item}Sort`, sort);
    if (isReversed) params.set(`${item}Reverse`, "1");
    if (page !== DEFAULT_VIEW.page) params.set(`${item}Page`, String(page));
  }
  return params.toString();
}

export function filterGames<T extends SortableGame>(games: T[], filter: GameFilter): T[] {
  const isShown: Record<GameFilter, (game: T) => boolean> = {
    all: () => true,
    private: (game) => game.visibility === "PRIVATE",
    public: (game) => game.visibility === "PUBLIC",
    ru: (game) => game.titleRu.trim() !== "",
    en: (game) => game.titleEn.trim() !== "",
  };
  return games.filter(isShown[filter]);
}

export function sortGames<T extends SortableGame>(
  games: T[],
  { sort, isReversed }: Pick<GameListView, "sort" | "isReversed">,
  locale: string,
): T[] {
  const collator = new Intl.Collator(locale, { numeric: true, sensitivity: "base" });
  const title = (game: T) => pickLocalizedGameText(locale, game.titleRu, game.titleEn);
  const byUpdated = (a: T, b: T) => b.updatedAt.getTime() - a.updatedAt.getTime();
  const compare: Record<GameSort, (a: T, b: T) => number> = {
    updated: byUpdated,
    created: (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
    title: (a, b) => collator.compare(title(a), title(b)),
    played: (a, b) => b.sessionCount - a.sessionCount,
  };
  const direction = isReversed ? -1 : 1;
  return [...games].sort(
    (a, b) => direction * compare[sort](a, b) || byUpdated(a, b) || a.id.localeCompare(b.id),
  );
}

/** A page past the end shows the last one: games may have been deleted since the link was made. */
export function pickGamePage<T>(items: T[], page: number) {
  const pageCount = Math.max(1, Math.ceil(items.length / GAMES_PER_PAGE));
  const current = Math.min(page, pageCount);
  const start = (current - 1) * GAMES_PER_PAGE;
  return { items: items.slice(start, start + GAMES_PER_PAGE), page: current, pageCount };
}
