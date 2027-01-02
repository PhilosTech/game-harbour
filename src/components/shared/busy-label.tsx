"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { BusyDots } from "@/components/shared/busy-dots";

type BusyLabelProps = {
  isBusy: boolean;
  children: ReactNode;
};

/** Button text that gives way to the dots; the button keeps its size. */
export function BusyLabel({ isBusy, children }: BusyLabelProps) {
  const t = useTranslations("common");

  return (
    <span className="relative inline-flex items-center justify-center">
      <span className={`inline-flex items-center gap-2 ${isBusy ? "busy-hide" : ""}`}>{children}</span>
      {isBusy ? (
        <span role="status" className="busy-show absolute inset-0 flex items-center justify-center">
          <BusyDots />
          <span className="sr-only">{t("wait")}</span>
        </span>
      ) : null}
    </span>
  );
}
