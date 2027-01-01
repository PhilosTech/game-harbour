import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { ResetLinkButton } from "@/components/admin/reset-link-button";
import { CopyButton } from "@/components/shared/copy-button";
import { routes } from "@/lib/routes";
import type { AdminHost } from "@/server/admin/hosts";

export async function HostRow({ host }: { host: AdminHost }) {
  const t = await getTranslations("admin.hosts");
  const locale = await getLocale();
  const format = await getFormatter();

  return (
    <li className="space-y-4 rounded-2xl border border-border bg-card p-5">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold break-words">{host.displayName}</h2>
        <p className="text-sm text-muted">
          {t("since", { date: format.dateTime(host.createdAt, { dateStyle: "medium" }) })}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <p className="min-w-0 flex-1 rounded-xl border border-border bg-background px-3 py-2 font-mono break-all">
          <span className="sr-only">{t("login")}: </span>
          {host.username}
        </p>
        <CopyButton text={host.username} />
      </div>
      <ul className="flex flex-wrap gap-2 text-xs">
        <li className="rounded-lg bg-white/8 px-2.5 py-1">
          {t("privateGames", { count: host.privateGames })}
        </li>
        <li className="rounded-lg bg-white/8 px-2.5 py-1">
          {host.publicGames > 0 ? (
            <Link
              href={routes.admin.games(locale, host.username)}
              className="underline hover:text-accent"
            >
              {t("publicGames", { count: host.publicGames })}
            </Link>
          ) : (
            t("publicGames", { count: 0 })
          )}
        </li>
        <li
          className={`rounded-lg px-2.5 py-1 ${
            host.hasRecoveryWord ? "bg-white/8" : "bg-amber-950/60 text-amber-100"
          }`}
        >
          {host.hasRecoveryWord ? t("hasWord") : t("noWord")}
        </li>
      </ul>
      <ResetLinkButton hostId={host.id} name={host.username} />
    </li>
  );
}
