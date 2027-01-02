"use client";

import { useTranslations } from "next-intl";
import { useCallback, useState } from "react";
import { AccountDialog } from "@/components/bridge/account-dialog";

type AccountButtonProps = {
  username: string;
  /** The name shown on wider screens. */
  label: string;
};

export function AccountButton({ username, label }: AccountButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const t = useTranslations("bridge");
  const close = useCallback(() => setIsOpen(false), []);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label={`${t("account")}: ${label}`}
        title={t("account")}
        className="group inline-flex h-11 min-w-11 items-center justify-center gap-2.5 rounded-lg text-sm md:h-9 md:pr-3 md:pl-1 md:hover:bg-white/8"
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent md:h-7 md:w-7">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-5 w-5 md:h-4 md:w-4"
            aria-hidden="true"
          >
            <circle cx="12" cy="8" r="4" />
            <path d="M4 20c0-4.4 3.6-7 8-7s8 2.6 8 7" />
          </svg>
        </span>
        <span className="hidden max-w-44 truncate font-medium md:block">{label}</span>
      </button>

      {isOpen ? (
        <AccountDialog username={username} onClose={close} />
      ) : null}
    </>
  );
}
