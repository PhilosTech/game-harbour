import { describe, expect, it } from "vitest";
import {
  GAMES_PER_PAGE,
  filterGames,
  gameListQuery,
  pickGamePage,
  readGameListViews,
  sortGames,
  type GameFilter,
  type GameSort,
  type SortableGame,
} from "@/lib/game-list";

const game = (id: string, fields: Partial<SortableGame>): SortableGame => ({
  id,
  titleRu: "",
  titleEn: "",
  visibility: "PRIVATE",
  createdAt: new Date(0),
  updatedAt: new Date(0),
  sessionCount: 0,
  ...fields,
});

const GAMES = [
  game("a", { titleRu: "Ярмарка", titleEn: "Fair", createdAt: new Date(3), updatedAt: new Date(10), sessionCount: 1 }),
  game("b", { titleRu: "Ёлка", titleEn: "Tree", createdAt: new Date(2), updatedAt: new Date(30), sessionCount: 1 }),
  game("c", { titleEn: "Anchor", createdAt: new Date(1), updatedAt: new Date(20), sessionCount: 5 }),
  game("d", { titleRu: "Жара", titleEn: "Heat", createdAt: new Date(4), updatedAt: new Date(5) }),
];
const order = (sort: GameSort, locale = "ru", isReversed = false) =>
  sortGames(GAMES, { sort, isReversed }, locale).map(({ id }) => id).join("");

describe("sortGames", () => {
  it("puts the newest dates first", () => {
    expect(order("updated")).toBe("bcad");
    expect(order("created")).toBe("dabc");
  });

  it("sorts titles in the language of the site", () => {
    expect(order("title", "en")).toBe("cadb");
    // "Ё" stands before "Ж"; a game without a Russian title uses its English one.
    expect(order("title", "ru").replace("c", "")).toBe("bda");
  });

  it("puts the most played first and breaks ties by the update date", () => {
    expect(order("played")).toBe("cbad");
  });

  it("reverses the order but not the tie-break", () => {
    expect(order("updated", "ru", true)).toBe("dacb");
    expect(order("title", "en", true)).toBe("bdac");
    expect(order("played", "ru", true)).toBe("dbac");
  });

  it("leaves the given list alone", () => {
    sortGames(GAMES, { sort: "title", isReversed: false }, "ru");
    expect(GAMES.map(({ id }) => id).join("")).toBe("abcd");
  });
});

describe("filterGames", () => {
  it("picks by visibility and by language", () => {
    const games = [...GAMES, game("e", { titleRu: "Сад", visibility: "PUBLIC" })];
    const ids = (filter: GameFilter) => filterGames(games, filter).map(({ id }) => id).join("");
    expect([ids("all"), ids("private"), ids("public")]).toEqual(["abcde", "abcd", "e"]);
    expect([ids("ru"), ids("en")]).toEqual(["abde", "abcd"]);
  });
});

describe("pickGamePage", () => {
  const items = Array.from({ length: GAMES_PER_PAGE * 2 + 1 }, (_, index) => index);

  it("cuts pages", () => {
    expect(pickGamePage(items, 1).items).toEqual(items.slice(0, GAMES_PER_PAGE));
    expect(pickGamePage(items, 3)).toMatchObject({ items: [GAMES_PER_PAGE * 2], page: 3, pageCount: 3 });
  });

  it("falls back to the last page", () => {
    expect(pickGamePage(items, 99).page).toBe(3);
    expect(pickGamePage([], 4)).toEqual({ items: [], page: 1, pageCount: 1 });
  });
});

describe("list parameters", () => {
  it("ignores values it does not know", () => {
    const expected = { sort: "updated", isReversed: false, filter: "all", page: 1 };
    expect(readGameListViews({})).toEqual({ my: expected, community: expected });
    expect(readGameListViews({ mySort: "price", myPage: "-2", myFilter: "ru", communityPage: ["0", "3"] })).toEqual({
      my: expected,
      community: expected,
    });
  });

  it("changes one list and keeps the other", () => {
    const views = readGameListViews({ mySort: "title", myReverse: "1", myFilter: "public", myPage: "2", communitySort: "played" });
    const query = gameListQuery(views, "community", { page: 3 });
    expect(query).toBe("myFilter=public&mySort=title&myReverse=1&myPage=2&communitySort=played&communityPage=3");
    expect(readGameListViews(Object.fromEntries(new URLSearchParams(query)))).toEqual({
      my: { sort: "title", isReversed: true, filter: "public", page: 2 },
      community: { sort: "played", isReversed: false, filter: "all", page: 3 },
    });
  });

  it("leaves defaults out of the address", () => {
    expect(gameListQuery(readGameListViews({ myPage: "2" }), "my", { page: 1 })).toBe("");
  });
});
