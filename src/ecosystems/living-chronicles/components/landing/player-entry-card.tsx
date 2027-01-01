import { getTranslations } from "next-intl/server";
import { PlayJoinForm } from "@/components/player/play-join-form";

export async function PlayerEntryCard() {
  const t = await getTranslations("chronicles");

  return (
    <section className="space-y-4 rounded-2xl border border-accent/30 bg-card p-5">
      <div className="space-y-1">
        <h2 className="font-display text-2xl leading-tight">{t("playerTitle")}</h2>
        <p className="text-sm text-muted">{t("playerHint")}</p>
      </div>
      <PlayJoinForm />
    </section>
  );
}
