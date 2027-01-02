import { getLocale, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import {
  actionGridClass,
  primaryActionButtonClass,
} from "@/components/bridge/action-button-styles";
import { GameDates } from "@/components/bridge/game-dates";
import { ReturnToSessionLink } from "@/components/bridge/return-to-session-link";
import { StartSessionButton } from "@/components/bridge/start-session-button";
import { GameFacts } from "@/ecosystems/living-chronicles/components/game-facts";
import { pickGameCover } from "@/ecosystems/living-chronicles/lib/game-cover";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import { routes } from "@/lib/routes";
import type { GameListItem } from "@/server/game-lists";

type GameCardProps = {
  game: GameListItem;
  /** Author of a public game. */
  badge?: string;
  activeSessionId?: string;
  /** Actions after the main one. */
  children: ReactNode;
};

export async function GameCard({
  game,
  badge,
  activeSessionId,
  children,
}: GameCardProps) {
  const t = await getTranslations("bridge");
  const locale = await getLocale();

  return (
    <li className="flex flex-col rounded-2xl border border-border bg-card">
      <div className="relative h-44 overflow-hidden rounded-t-2xl bg-background">
        {/* Game pictures come from storage, already sized for the web. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={pickGameCover(game)}
          alt=""
          width={1200}
          height={800}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover"
        />
        {badge ? (
          <span className="absolute top-3 left-3 rounded-lg bg-background/85 px-2.5 py-1 text-xs">
            {badge}
          </span>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-display text-xl leading-tight text-balance">
          {pickLocalizedGameText(locale, game.titleRu, game.titleEn)}
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          {pickLocalizedGameText(
            locale,
            game.descriptionRu,
            game.descriptionEn,
          )}
        </p>
        <GameFacts game={game} />
        <GameDates createdAt={game.createdAt} updatedAt={game.updatedAt} />
        <div className="mt-auto">
          <div className={actionGridClass}>
            {activeSessionId ? (
              <ReturnToSessionLink
                href={routes.chronicles.session(locale, activeSessionId)}
                label={t("returnToSession")}
                className={primaryActionButtonClass}
              />
            ) : (
              <StartSessionButton
                gameId={game.id}
                sceneCount={game._count.scenes}
              />
            )}
            {children}
          </div>
        </div>
      </div>
    </li>
  );
}
