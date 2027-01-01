import { getTranslations } from "next-intl/server";
import { PlayJoinForm } from "@/components/player/play-join-form";
import { EntryShell } from "@/components/shared/entry-shell";

export default async function PlayPage() {
  const t = await getTranslations("play");

  return (
    <EntryShell
      title={t("title")}
    >
      <section className="rounded-2xl border border-border bg-card p-5">
        <PlayJoinForm />
      </section>
    </EntryShell>
  );
}
