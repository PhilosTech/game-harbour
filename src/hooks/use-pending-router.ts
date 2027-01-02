"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

/** Router that knows when the next page has arrived, so the button that started it stays blocked till then. */
export function usePendingRouter() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return {
    isPending,
    push: (href: string, options?: { scroll?: boolean }) => startTransition(() => router.push(href, options)),
    replace: (href: string) => startTransition(() => router.replace(href)),
    refresh: () => startTransition(() => router.refresh()),
  };
}
