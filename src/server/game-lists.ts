import { GameVisibility, type Prisma } from "@prisma/client";
import { coverSceneSelect } from "@/ecosystems/living-chronicles/lib/game-cover";
import { db } from "@/lib/db";
import { filterGames, pickGamePage, sortGames, type GameListView } from "@/lib/game-list";

const cardInclude = {
  heroSlots: { orderBy: { order: "asc" }, select: { id: true, labelRu: true, labelEn: true } },
  scenes: coverSceneSelect,
  host: { select: { displayName: true, username: true } },
  _count: { select: { scenes: true, endings: true, liveSessions: true } },
} satisfies Prisma.GameTemplateInclude;

export type GameListItem = Prisma.GameTemplateGetPayload<{ include: typeof cardInclude }>;

/** Titles sort by the reader's language with a fallback, which SQL cannot do here, so short rows are sorted first. */
async function listGames(where: Prisma.GameTemplateWhereInput, view: GameListView, locale: string) {
  const rows = await db.gameTemplate.findMany({
    where,
    select: {
      id: true,
      titleRu: true,
      titleEn: true,
      visibility: true,
      createdAt: true,
      updatedAt: true,
      // A room closed before the game began does not count as played.
      _count: { select: { liveSessions: { where: { startedAt: { not: null } } } } },
    },
  });
  const sortable = rows.map(({ _count, ...row }) => ({ ...row, sessionCount: _count.liveSessions }));
  const shown = sortGames(filterGames(sortable, view.filter), view, locale);
  const { items, ...position } = pickGamePage(shown, view.page);

  const games = await db.gameTemplate.findMany({
    where: { id: { in: items.map((item) => item.id) } },
    include: cardInclude,
  });
  const byId = new Map(games.map((game) => [game.id, game]));
  return {
    ...position,
    /** Before the filter. */
    total: rows.length,
    games: items.flatMap((item) => byId.get(item.id) ?? []),
  };
}

export type GameListPage = Awaited<ReturnType<typeof listGames>>;

export function listHostGames(hostId: string, view: GameListView, locale: string) {
  return listGames({ hostId, archivedAt: null }, view, locale);
}

export function listCommunityGames(excludeHostId: string, view: GameListView, locale: string) {
  return listGames(
    { hostId: { not: null, notIn: [excludeHostId] }, visibility: GameVisibility.PUBLIC, archivedAt: null },
    view,
    locale,
  );
}
