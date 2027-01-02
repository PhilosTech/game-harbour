"use client";

import { WaitingText } from "@/components/shared/waiting-text";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { RecoveryWordEditor } from "@/components/bridge/recovery-word-editor";
import { SignOutButton } from "@/components/bridge/sign-out-button";
import { FieldStatus } from "@/components/shared/field-status";
import { useHostRecovery } from "@/hooks/use-host-recovery";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";

type AccountDialogProps = {
  username: string;
  onClose: () => void;
};

const valueClass =
  "rounded-xl border border-border bg-background px-3 py-2 break-words";

export function AccountDialog({ username, onClose }: AccountDialogProps) {
  const t = useTranslations("bridge");
  const locale = useLocale();
  const router = useRouter();
  const { recovery, hasLoadError, saveWord } = useHostRecovery();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const onSave = async (word: string) => {
    const isSaved = await saveWord(word);
    // Takes the "add a secret word" reminder off the dashboard.
    if (isSaved) router.refresh();
    return isSaved;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 sm:items-center"
      role="presentation"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="account-modal-title"
        className="max-h-full w-full max-w-md space-y-4 overflow-y-auto rounded-2xl border border-border bg-card p-5 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="account-modal-title" className="font-display text-2xl leading-tight">
          {t("accountModalTitle")}
        </h2>
        <div className="space-y-2">
          <p className="text-sm text-muted">{t("username")}</p>
          <p className={`${valueClass} font-mono text-lg`}>{username}</p>
        </div>
        {recovery ? (
          <>
            <RecoveryWordEditor word={recovery.recoveryWord} onSave={onSave} />
            <div className="space-y-2">
              <p className="text-sm text-muted">{t("lastGame")}</p>
              <p className={valueClass}>
                {recovery.lastGame
                  ? pickLocalizedGameText(
                      locale,
                      recovery.lastGame.titleRu,
                      recovery.lastGame.titleEn,
                    )
                  : t("noLastGame")}
              </p>
            </div>
          </>
        ) : hasLoadError ? (
          <FieldStatus tone="error">{t("recoveryLoadFailed")}</FieldStatus>
        ) : (
          <p role="status" className="text-sm text-muted">
            <WaitingText>{t("loading")}</WaitingText>
          </p>
        )}
        <p className="text-sm text-muted">{t("accountModalHint")}</p>
        <button
          type="button"
          onClick={onClose}
          className="min-h-11 w-full rounded-xl border border-border px-4 text-sm hover:border-accent"
        >
          {t("close")}
        </button>
        {/* Wider screens have it in the header. */}
        <div className="md:hidden">
          <SignOutButton variant="dialog" />
        </div>
      </div>
    </div>
  );
}
