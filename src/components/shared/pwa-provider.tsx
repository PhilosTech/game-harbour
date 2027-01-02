"use client";

import dynamic from "next/dynamic";
import type { ReactNode } from "react";

const SerwistProvider = dynamic(
  () => import("@serwist/next/react").then((m) => m.SerwistProvider),
  { ssr: false },
);

export function PwaProvider({ children }: { children: ReactNode }) {
  // A worker left in public/ by a local build would serve its stale chunks to the dev server.
  return (
    <SerwistProvider swUrl="/sw.js" disable={process.env.NODE_ENV === "development"}>
      {children}
    </SerwistProvider>
  );
}
