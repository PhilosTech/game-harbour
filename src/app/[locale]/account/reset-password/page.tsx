import { getTranslations } from "next-intl/server";
import { ResetPasswordForm } from "@/components/bridge/reset-password-form";
import { EntryShell } from "@/components/shared/entry-shell";

export default async function ResetPasswordPage() {
  const t = await getTranslations("bridge");

  return (
    <EntryShell
      eyebrow={t("title")}
      title={t("resetPasswordTitle")}
    >
      <ResetPasswordForm />
    </EntryShell>
  );
}
