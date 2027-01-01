import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { AdminLoginForm } from "@/components/admin/admin-login-form";
import { EntryShell } from "@/components/shared/entry-shell";
import { routes } from "@/lib/routes";
import { isAdmin } from "@/server/admin/access";

type Props = {
  params: Promise<{ locale: string }>;
};

export default async function AdminLoginPage({ params }: Props) {
  const { locale } = await params;
  if (await isAdmin()) redirect(routes.admin.overview(locale));
  const t = await getTranslations("admin.login");

  return (
    <EntryShell title={t("title")}>
      <AdminLoginForm />
    </EntryShell>
  );
}
