import { getTranslations } from "next-intl/server";
import { AdminSearch } from "@/components/admin/admin-search";
import { HostRow } from "@/components/admin/host-row";
import { requireAdminPage } from "@/server/admin/access";
import { listHosts } from "@/server/admin/hosts";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string | string[] }>;
};

export default async function AdminHostsPage({ params, searchParams }: Props) {
  await requireAdminPage((await params).locale);
  const t = await getTranslations("admin");
  const query = [(await searchParams).q ?? ""].flat()[0];
  const hosts = await listHosts(query);

  return (
    <>
      <h1 className="font-display text-3xl leading-tight">{t("nav.hosts")}</h1>
      <AdminSearch label={t("hostsSearch")} query={query} />
      {hosts.length === 0 ? (
        <p className="text-sm text-muted">{t("nothingFound")}</p>
      ) : (
        <ul className="grid items-start gap-4 lg:grid-cols-2">
          {hosts.map((host) => (
            <HostRow key={host.id} host={host} />
          ))}
        </ul>
      )}
    </>
  );
}
