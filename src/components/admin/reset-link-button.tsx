"use client";

import { BusyLabel } from "@/components/shared/busy-label";
import { useConfirm } from "@/hooks/use-confirm";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { CopyButton } from "@/components/shared/copy-button";
import { FieldStatus } from "@/components/shared/field-status";
import { routes } from "@/lib/routes";
import { sendJson } from "@/lib/send-json";

type ResetLinkButtonProps = {
  hostId: string;
  name: string;
};

export function ResetLinkButton({ hostId, name }: ResetLinkButtonProps) {
  const t = useTranslations("admin.hosts");
  const locale = useLocale();
  const confirm = useConfirm();
  const [link, setLink] = useState<string | null>(null);
  const [hasError, setHasError] = useState(false);
  const [isBusy, setIsBusy] = useState(false);

  const createLink = async () => {
    if (!(await confirm({ text: t("resetLinkConfirm", { name }), confirmLabel: t("resetLink") }))) return;
    setIsBusy(true);
    setHasError(false);
    const { data, code } = await sendJson<{ token: string }>(
      `/api/admin/hosts/${hostId}/reset-link`,
      "POST",
    );
    setIsBusy(false);
    if (code !== null) {
      setHasError(true);
      return;
    }
    setLink(
      `${window.location.origin}${routes.account.resetRequest(locale, data.token)}`,
    );
  };

  if (link) {
    return (
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <p className="min-w-0 flex-1 truncate rounded-xl border border-accent/60 bg-background px-3 py-2 text-sm">
            {link}
          </p>
          <CopyButton text={link} />
        </div>
        <p className="text-xs text-muted">{t("resetLinkReady")}</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={createLink}
        disabled={isBusy}
        className="min-h-11 w-full rounded-xl border border-border px-4 text-sm hover:border-accent disabled:opacity-60"
      >
        <BusyLabel isBusy={isBusy}>{t("resetLink")}</BusyLabel>
      </button>
      {hasError ? (
        <FieldStatus tone="error">{t("resetLinkFailed")}</FieldStatus>
      ) : null}
    </div>
  );
}
