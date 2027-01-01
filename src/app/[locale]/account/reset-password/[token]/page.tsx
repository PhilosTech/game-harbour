import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { ResetPasswordForm } from "@/components/bridge/reset-password-form";
import { ResetRequestStatus } from "@/components/bridge/reset-request-status";
import { EntryShell } from "@/components/shared/entry-shell";
import { routes } from "@/lib/routes";
import { getResetRequestView } from "@/server/password-reset";

// The address is a secret: keep it out of search engines and Referer headers.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

type Props = {
  params: Promise<{ locale: string; token: string }>;
};

export default async function ResetRequestPage({ params }: Props) {
  const { locale, token } = await params;
  const t = await getTranslations("recovery");
  const view = await getResetRequestView(token);
  if (!view) notFound();

  const base = process.env.NEXT_PUBLIC_APP_URL ?? "";

  return (
    <EntryShell title={t(`${view.state}Title`)}>
      {view.state === "approved" ? (
        <ResetPasswordForm token={token} username={view.username} />
      ) : (
        <ResetRequestStatus
          state={view.state}
          url={`${base}${routes.account.resetRequest(locale, token)}`}
        />
      )}
    </EntryShell>
  );
}
