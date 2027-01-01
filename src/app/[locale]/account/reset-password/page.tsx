import { getTranslations } from "next-intl/server";
import { ResetRequestForm } from "@/components/bridge/reset-request-form";
import { EntryShell } from "@/components/shared/entry-shell";

export default async function ResetPasswordPage() {
  const t = await getTranslations("bridge");

  return (
    <EntryShell eyebrow={t("title")} title={t("resetPasswordTitle")}>
      <ResetRequestForm />
    </EntryShell>
  );
}
