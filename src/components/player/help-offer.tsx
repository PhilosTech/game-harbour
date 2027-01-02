"use client";

import { BusyLabel } from "@/components/shared/busy-label";
import { useTranslations } from "next-intl";
import { useState } from "react";

export type OfferHelp = (taskId: string, offered: boolean) => Promise<{ ok: boolean }>;

type HelpOfferProps = {
  taskId: string;
  isOffered: boolean;
  onOffer: OfferHelp;
};

/** Another hero's task: offer a hand, the host decides whether it counts. */
export function HelpOffer({ taskId, isOffered, onOffer }: HelpOfferProps) {
  const t = useTranslations("addOns.player");
  const [hasFailed, setHasFailed] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const toggle = async () => {
    setIsBusy(true);
    const { ok } = await onOffer(taskId, !isOffered);
    setHasFailed(!ok);
    setIsBusy(false);
  };

  return (
    <div className="mt-2 text-sm">
      <button
        type="button"
        aria-pressed={isOffered}
        onClick={() => void toggle()}
        disabled={isBusy}
        className={`min-h-11 w-full rounded-xl border px-3 py-2 focus-visible:outline-2 focus-visible:outline-accent ${
          isOffered ? "border-accent bg-accent/25 font-semibold" : "border-border bg-white/5"
        }`}
      >
        <BusyLabel isBusy={isBusy}>{isOffered ? t("helpOffered") : t("offerHelp")}</BusyLabel>
      </button>
      {hasFailed ? (
        <p role="alert" className="mt-1 text-red-300">
          {t("helpFailed")}
        </p>
      ) : null}
    </div>
  );
}
