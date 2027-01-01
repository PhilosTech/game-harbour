import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { routes } from "@/lib/routes";

type HostEntryCardProps = {
  locale: string;
};

export async function HostEntryCard({ locale }: HostEntryCardProps) {
  const t = await getTranslations("chronicles");

  return (
    <section className="space-y-4 rounded-2xl border border-border bg-card p-5">
      <div className="space-y-1">
        <h2 className="font-display text-2xl leading-tight">{t("hostTitle")}</h2>
        <p className="text-sm text-muted">{t("hostHint")}</p>
      </div>
      <div className="flex flex-col gap-3">
        <Link
          href={routes.chronicles.bridge(locale)}
          className="inline-flex min-h-12 items-center justify-center rounded-xl bg-accent px-5 font-semibold text-background hover:bg-accent-hover"
        >
          {t("hostLogin")}
        </Link>
        <Link
          href={routes.account.register(locale)}
          className="inline-flex min-h-12 items-center justify-center rounded-xl border border-border px-5 text-sm text-muted hover:border-accent hover:text-foreground"
        >
          {t("hostRegister")}
        </Link>
      </div>
    </section>
  );
}
