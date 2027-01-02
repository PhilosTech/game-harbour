"use client";

import { useLinkStatus } from "next/link";
import type { ReactNode } from "react";
import { BusyLabel } from "@/components/shared/busy-label";

/** Goes inside a `Link`: shows the dots until the next page arrives. */
export function LinkLabel({ children }: { children: ReactNode }) {
  const { pending } = useLinkStatus();
  return <BusyLabel isBusy={pending}>{children}</BusyLabel>;
}
