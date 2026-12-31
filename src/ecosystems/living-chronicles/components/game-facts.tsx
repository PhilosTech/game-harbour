import { DEFAULT_LEVEL } from "@/ecosystems/living-chronicles/game-state";
import { readGameLevel, readSavedDuration } from "@/ecosystems/living-chronicles/lib/generation-settings";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import { getLocale, getTranslations } from "next-intl/server";

type GameFactsProps = {
  game: {
    titleRu: string;
    titleEn: string;
    generationSettings: unknown;
    heroSlots: { id: string; labelRu: string; labelEn: string }[];
    _count: { scenes: number; endings: number };
  };
};

/** Short facts that tell a host who the game suits. */
export async function GameFacts({ game }: GameFactsProps) {
  const t = await getTranslations("gameFacts");
  const locale = await getLocale();
  const duration = readSavedDuration(game.generationSettings);
  const languages = [game.titleRu.trim() && "RU", game.titleEn.trim() && "EN"].filter(Boolean);

  const facts = [
    game.heroSlots.length > 0 ? t("players", { count: game.heroSlots.length }) : null,
    t(`levels.${readGameLevel(game.generationSettings) ?? DEFAULT_LEVEL}`),
    duration ? t("duration", { minutes: duration }) : null,
    t("scenes", { count: game._count.scenes }),
    game._count.endings > 0 ? t("endings", { count: game._count.endings }) : null,
    languages.join(" / "),
  ].filter(Boolean);

  return (
    <div className="mt-3 space-y-2">
      <ul className="flex flex-wrap gap-2 text-xs">
        {facts.map((fact) => (
          <li key={fact} className="rounded-lg bg-white/8 px-2.5 py-1">
            {fact}
          </li>
        ))}
      </ul>
      {game.heroSlots.length > 0 ? (
        <p className="text-xs text-muted">
          {t("roles", {
            roles: game.heroSlots.map((slot) => pickLocalizedGameText(locale, slot.labelRu, slot.labelEn)).join(", "),
          })}
        </p>
      ) : null}
    </div>
  );
}
