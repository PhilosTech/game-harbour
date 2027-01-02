import type { ReactNode } from "react";
import { BusyDots } from "@/components/shared/busy-dots";

/** A line of text that is waiting for something, with the dots after it. */
export function WaitingText({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2">
      {children}
      <BusyDots className="text-accent" />
    </span>
  );
}
