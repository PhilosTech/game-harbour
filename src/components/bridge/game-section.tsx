import type { ReactNode } from "react";
import { GameListPages } from "@/components/bridge/game-list-pages";
import { GameListToolbar } from "@/components/bridge/game-list-toolbar";
import type { GameListKey, GameListViews } from "@/lib/game-list";
import type { GameListPage } from "@/server/game-lists";

type GameSectionProps = {
  listKey: GameListKey;
  list: GameListPage;
  views: GameListViews;
  title: string;
  hint: string;
  /** Shown instead of the grid when there are no games. */
  emptyText: string;
  /** Shown when there are games, but none pass the filter. */
  filteredOutText: string;
  children: ReactNode;
  footer?: ReactNode;
};

export function GameSection({
  listKey,
  list,
  views,
  title,
  hint,
  emptyText,
  filteredOutText,
  children,
  footer,
}: GameSectionProps) {
  const anchor = `${listKey}-games`;

  return (
    <section id={anchor} className="space-y-5">
      <div className="max-w-2xl space-y-1">
        <h2 className="font-display text-3xl leading-tight">{title}</h2>
        <p className="text-sm text-muted">{hint}</p>
      </div>
      {list.total > 0 ? <GameListToolbar listKey={listKey} views={views} /> : null}
      {list.games.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-muted/40 bg-card/50 p-5 text-sm text-muted">
          {list.total === 0 ? emptyText : filteredOutText}
        </p>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">{children}</ul>
      )}
      {list.games.length > 0 ? (
        <GameListPages
          listKey={listKey}
          views={views}
          page={list.page}
          pageCount={list.pageCount}
          anchor={anchor}
        />
      ) : null}
      {footer}
    </section>
  );
}
