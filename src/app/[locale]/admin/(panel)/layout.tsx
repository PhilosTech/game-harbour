import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { AdminNav } from "@/components/admin/admin-nav";
import { requireAdminPage } from "@/server/admin/access";
import { countPendingResetRequests } from "@/server/admin/overview";

export const metadata: Metadata = { robots: { index: false, follow: false } };

type Props = {
  children: ReactNode;
  params: Promise<{ locale: string }>;
};

export default async function AdminLayout({ children, params }: Props) {
  await requireAdminPage((await params).locale);
  const t = await getTranslations("admin");
  const pendingCount = await countPendingResetRequests();

  return (
    <main className="mx-auto min-h-page max-w-6xl space-y-6 px-4 pt-4 pb-[calc(env(safe-area-inset-bottom)+2rem)]">
      <p className="text-sm font-medium text-accent">{t("title")}</p>
      <div className="grid gap-6 md:grid-cols-[13rem_minmax(0,1fr)]">
        <AdminNav pendingCount={pendingCount} />
        <div className="min-w-0 space-y-6">{children}</div>
      </div>
    </main>
  );
}
