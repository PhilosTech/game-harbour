import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { LoginForm } from "@/components/bridge/login-form";
import { EntryShell } from "@/components/shared/entry-shell";

export default async function BridgeLoginPage() {
  const t = await getTranslations("bridge");

  return (
    <EntryShell
      eyebrow={t("title")}
      title={t("loginRequired")}
    >
      <Suspense fallback={null}>
        <LoginForm />
      </Suspense>
    </EntryShell>
  );
}
