"use client";

import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CopyButton } from "@/components/shared/copy-button";
import { entryCardClass, submitButtonClass } from "@/components/shared/form-card";
import { routes } from "@/lib/routes";

type ResetRequestStatusProps = {
  state: "pending" | "rejected" | "used" | "expired";
  /** Full address of this page. */
  url: string;
};

export function ResetRequestStatus({ state, url }: ResetRequestStatusProps) {
  const t = useTranslations("recovery");
  const locale = useLocale();
  const router = useRouter();

  return (
    <div className={entryCardClass}>
      <p className="text-sm leading-relaxed">{t(state)}</p>
      {state === "pending" ? (
        <>
          <button
            type="button"
            onClick={() => router.refresh()}
            className={submitButtonClass}
          >
            {t("checkAgain")}
          </button>
          <div className="grid">
            <CopyButton text={url} label={t("copyLink")} />
          </div>
        </>
      ) : (
        <Link
          href={
            state === "used"
              ? routes.account.login(locale)
              : routes.account.resetPassword(locale)
          }
          className={submitButtonClass}
        >
          {t(state === "used" ? "toLogin" : "newRequest")}
        </Link>
      )}
    </div>
  );
}
