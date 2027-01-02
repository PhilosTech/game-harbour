"use client";

import { useTranslations } from "next-intl";
import { useCallback, useState } from "react";
import { AccountDialog } from "@/components/bridge/account-dialog";

type AccountButtonProps = {
  username: string;
};

export function AccountButton({ username }: AccountButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const t = useTranslations("bridge");
  const close = useCallback(() => setIsOpen(false), []);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label={t("account")}
        className="inline-flex h-[2.875rem] w-[2.875rem] shrink-0 items-center justify-center rounded-xl border border-border bg-card/95 shadow-sm backdrop-blur-sm hover:border-accent"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-5 w-5"
          aria-hidden="true"
        >
          <circle cx="12" cy="8" r="4" />
          <path d="M4 20c0-4.4 3.6-7 8-7s8 2.6 8 7" />
        </svg>
      </button>

      {isOpen ? (
        <AccountDialog username={username} onClose={close} />
      ) : null}
    </>
  );
}
