import { getTranslations } from "next-intl/server";
import { AdminSearch } from "@/components/admin/admin-search";
import { PublicGameCard } from "@/components/admin/public-game-card";
import { requireAdminPage } from "@/server/admin/access";
import { listPublicGames } from "@/server/admin/public-games";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string | string[] }>;
};

export default async function AdminGamesPage({ params, searchParams }: Props) {
  await requireAdminPage((await params).locale);
  const t = await getTranslations("admin");
  const query = [(await searchParams).q ?? ""].flat()[0];
  const games = await listPublicGames(query);

  return (
    <>
      <h1 className="font-display text-3xl leading-tight">{t("nav.games")}</h1>
      <AdminSearch key={query} label={t("gamesSearch")} query={query} />
      {games.length === 0 ? (
        <p className="text-sm text-muted">{t("nothingFound")}</p>
      ) : (
        <ul className="space-y-4">
          {games.map((game) => (
            <PublicGameCard key={game.id} game={game} />
          ))}
        </ul>
      )}
    </>
  );
}
