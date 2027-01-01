import { getFormatter, getTranslations } from "next-intl/server";
import { requireAdminPage } from "@/server/admin/access";
import { getAdminOverview } from "@/server/admin/overview";

type Props = {
  params: Promise<{ locale: string }>;
};

const STATS = ["hosts", "newHosts", "publicGames", "privateGames", "rooms"] as const;

export default async function AdminOverviewPage({ params }: Props) {
  await requireAdminPage((await params).locale);
  const t = await getTranslations("admin");
  const format = await getFormatter();
  const { stats, actions } = await getAdminOverview();

  return (
    <>
      <h1 className="font-display text-3xl leading-tight">{t("nav.overview")}</h1>
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {STATS.map((key) => (
          <div
            key={key}
            className="flex flex-col-reverse justify-end gap-1 rounded-2xl border border-border bg-card p-4"
          >
            <dt className="text-sm text-muted">{t(`stats.${key}`)}</dt>
            <dd className="font-display text-3xl text-accent">{stats[key]}</dd>
          </div>
        ))}
      </dl>
      <section className="space-y-3">
        <h2 className="font-display text-2xl leading-tight">{t("log.title")}</h2>
        {actions.length === 0 ? (
          <p className="text-sm text-muted">{t("log.empty")}</p>
        ) : (
          <ul className="divide-y divide-border rounded-2xl border border-border bg-card px-4">
            {actions.map(({ id, action, target, createdAt }) => (
              <li key={id} className="py-3 text-sm">
                <p className="break-words">
                  {t.has(`log.${action}`) ? t(`log.${action}`) : action}
                  {action === "RESET_REJECTED" ? null : `: ${target}`}
                </p>
                <p className="text-xs text-muted">
                  {format.dateTime(createdAt, {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
