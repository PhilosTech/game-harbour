"use client";

import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";

export type ConsoleTab = { id: string; label: string; content: ReactNode };

const TABLET_QUERY = "(min-width: 768px)";

/**
 * Journal, notes and the rest under the columns. Collapsed by default on phones;
 * pressing the open tab again collapses it. Rendered only on the client (room state comes over the socket).
 */
export function ConsoleBottomTabs({ tabs }: { tabs: ConsoleTab[] }) {
  const [openId, setOpenId] = useState<string | null>(() =>
    typeof window !== "undefined" && window.matchMedia(TABLET_QUERY).matches ? (tabs[0]?.id ?? null) : null,
  );
  const buttonsRef = useRef<Array<HTMLButtonElement | null>>([]);
  const open = tabs.find((tab) => tab.id === openId) ?? null;

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = (index + step + tabs.length) % tabs.length;
    buttonsRef.current[next]?.focus();
    setOpenId(tabs[next].id);
  };

  return (
    <section className="rounded-2xl border border-border bg-card p-2 sm:p-4">
      <div role="tablist" className="flex flex-wrap gap-2">
        {tabs.map((tab, index) => {
          const isOpen = tab.id === openId;
          return (
            <button
              key={tab.id}
              ref={(node) => {
                buttonsRef.current[index] = node;
              }}
              type="button"
              role="tab"
              id={`console-tab-${tab.id}`}
              aria-selected={isOpen}
              aria-expanded={isOpen}
              aria-controls={`console-tabpanel-${tab.id}`}
              tabIndex={isOpen || (openId === null && index === 0) ? 0 : -1}
              onKeyDown={(event) => onKeyDown(event, index)}
              onClick={() => setOpenId(isOpen ? null : tab.id)}
              className={`min-h-11 rounded-xl px-4 text-sm focus-visible:outline-2 focus-visible:outline-accent ${
                isOpen ? "bg-accent font-semibold text-background" : "border border-border hover:border-accent"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
      {open ? (
        <div
          role="tabpanel"
          id={`console-tabpanel-${open.id}`}
          aria-labelledby={`console-tab-${open.id}`}
          className="mt-3"
        >
          {open.content}
        </div>
      ) : null}
    </section>
  );
}
