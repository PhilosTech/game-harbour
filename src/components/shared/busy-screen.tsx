import type { ReactNode } from "react";
import { BusyDots } from "@/components/shared/busy-dots";

/** Takes the place of a screen whose data is still on its way. */
export function BusyScreen({ children }: { children: ReactNode }) {
  return (
    <div role="status" className="busy-show flex flex-col items-center gap-5 px-4 py-16 text-center">
      <BusyDots className="text-4xl text-accent" />
      <p className="text-muted">{children}</p>
    </div>
  );
}
