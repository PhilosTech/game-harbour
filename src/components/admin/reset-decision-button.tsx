"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FieldStatus } from "@/components/shared/field-status";
import { sendJson } from "@/lib/send-json";

type ResetDecisionButtonProps = {
  requestId: string;
  /** Approves for this host; rejects the request when absent. */
  hostId?: string;
  label: string;
  confirmText: string;
};

export function ResetDecisionButton({
  requestId,
  hostId,
  label,
  confirmText,
}: ResetDecisionButtonProps) {
  const t = useTranslations("admin.requests");
  const router = useRouter();
  const [hasError, setHasError] = useState(false);
  const [isBusy, setIsBusy] = useState(false);

  const decide = async () => {
    if (!window.confirm(confirmText)) return;
    setIsBusy(true);
    const { code } = await sendJson(
      `/api/admin/reset-requests/${requestId}`,
      "POST",
      hostId ? { decision: "approve", hostId } : { decision: "reject" },
    );
    setIsBusy(false);
    setHasError(code !== null);
    if (code === null) router.refresh();
  };

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={decide}
        disabled={isBusy}
        className={`min-h-11 w-full rounded-xl px-4 text-sm break-words disabled:opacity-60 ${
          hostId
            ? "bg-accent font-semibold text-background hover:bg-accent-hover"
            : "border border-red-900/50 text-red-300 hover:border-red-500"
        }`}
      >
        {isBusy ? "..." : label}
      </button>
      {hasError ? <FieldStatus tone="error">{t("failed")}</FieldStatus> : null}
    </div>
  );
}
