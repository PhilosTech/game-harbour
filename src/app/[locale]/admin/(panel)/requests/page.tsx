import { getTranslations } from "next-intl/server";
import { ResetRequestCard } from "@/components/admin/reset-request-card";
import { requireAdminPage } from "@/server/admin/access";
import { listPendingResetRequests } from "@/server/admin/reset-requests";

type Props = {
  params: Promise<{ locale: string }>;
};

export default async function AdminRequestsPage({ params }: Props) {
  await requireAdminPage((await params).locale);
  const t = await getTranslations("admin");
  const requests = await listPendingResetRequests();

  return (
    <>
      <div className="space-y-2">
        <h1 className="font-display text-3xl leading-tight">{t("nav.requests")}</h1>
        <p className="max-w-2xl text-sm text-muted">{t("requests.hint")}</p>
      </div>
      {requests.length === 0 ? (
        <p className="text-sm text-muted">{t("requests.empty")}</p>
      ) : (
        <ul className="space-y-4">
          {requests.map((request) => (
            <ResetRequestCard key={request.id} request={request} />
          ))}
        </ul>
      )}
    </>
  );
}
