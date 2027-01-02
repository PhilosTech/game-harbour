import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { PublicGameActions } from "@/components/admin/public-game-actions";
import { BridgeBackLink } from "@/components/bridge/bridge-back-link";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import { routes } from "@/lib/routes";
import { requireAdminPage } from "@/server/admin/access";
import { getPublicGame } from "@/server/admin/public-games";

type Props = {
  params: Promise<{ locale: string; gameId: string }>;
};

export default async function AdminGamePage({ params }: Props) {
  const { locale, gameId } = await params;
  await requireAdminPage(locale);
  const t = await getTranslations("admin.games");
  const game = await getPublicGame(gameId);
  // Also the way out after the game was deleted or returned from this page.
  if (!game) redirect(routes.admin.games(locale));

  return (
    <>
      <header className="space-y-3">
        <BridgeBackLink href={routes.admin.games(locale)} label={t("back")} />
        <h1 className="font-display text-3xl leading-tight break-words">
          {pickLocalizedGameText(locale, game.titleRu, game.titleEn)}
        </h1>
        <p className="text-sm">
          {t("author", { name: game.host?.username ?? t("unknownAuthor") })}
        </p>
        <p className="text-sm text-muted">
          {pickLocalizedGameText(locale, game.descriptionRu, game.descriptionEn)}
        </p>
        <div className="grid max-w-md items-start gap-2 min-[400px]:grid-cols-2">
          <PublicGameActions game={game} />
        </div>
      </header>
      <ol className="space-y-4">
        {game.scenes.map((scene, index) => (
          <li
            key={scene.id}
            className="space-y-3 rounded-2xl border border-border bg-card p-5"
          >
            <h2 className="font-display text-xl">
              {[t("scene", { number: index + 1 }), pickLocalizedGameText(locale, scene.titleRu, scene.titleEn)]
                .filter(Boolean)
                .join(". ")}
            </h2>
            <p className="text-sm leading-relaxed whitespace-pre-line break-words">
              {pickLocalizedGameText(locale, scene.contentRu, scene.contentEn)}
            </p>
            <div className="flex flex-wrap gap-3">
              {[scene.imageUrl, ...scene.illustrations.map(({ imageUrl }) => imageUrl)]
                .filter((url): url is string => Boolean(url))
                .map((url) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={url}
                    src={url}
                    alt={t("scene", { number: index + 1 })}
                    width={600}
                    height={400}
                    loading="lazy"
                    className="h-40 w-auto rounded-xl object-cover"
                  />
                ))}
            </div>
          </li>
        ))}
      </ol>
    </>
  );
}
