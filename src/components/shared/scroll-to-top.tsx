"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "@/i18n/navigation";

/**
 * Next.js keeps the scroll position when the new page's top is already in view.
 * Here every new page starts from the top; back and forward keep the browser's position.
 */
export function ScrollToTop() {
  const pathname = usePathname();
  const historyPath = useRef<string | null>(null);

  useEffect(() => {
    const onPopState = () => {
      historyPath.current = window.location.pathname;
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    const isHistoryMove = historyPath.current === window.location.pathname;
    historyPath.current = null;
    if (!isHistoryMove && !window.location.hash) {
      window.scrollTo(0, 0);
    }
  }, [pathname]);

  return null;
}
