"use client";

import { useEffect, useState, type ReactNode } from "react";

/** Stays clear over the page picture at the top and turns solid once content scrolls under it. */
export function StickyHeader({ children }: { children: ReactNode }) {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const update = () => setIsScrolled(window.scrollY > 8);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    <header
      className={`sticky top-0 z-30 flex h-(--header-height) items-center justify-between gap-2 border-b px-4 pt-[env(safe-area-inset-top)] transition-colors ${
        isScrolled ? "border-border bg-background" : "border-transparent"
      }`}
    >
      {children}
    </header>
  );
}
