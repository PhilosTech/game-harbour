import { getTranslations } from "next-intl/server";
import { RegisterForm } from "@/components/bridge/register-form";
import { EntryShell } from "@/components/shared/entry-shell";

export default async function BridgeRegisterPage() {
  const t = await getTranslations("bridge");

  return (
    <EntryShell
      eyebrow={t("title")}
      title={t("registerTitle")}
      subtitle={t("registerSubtitle")}
    >
      <RegisterForm />
    </EntryShell>
  );
}
