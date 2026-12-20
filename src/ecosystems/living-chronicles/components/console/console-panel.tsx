import type { ReactNode } from "react";
import { panelClass, panelTitleClass } from "./console-styles";

type ConsolePanelProps = {
  title: string;
  /** Ties the heading to the section for screen readers. */
  id: string;
  className?: string;
  children: ReactNode;
};

export function ConsolePanel({ title, id, className = "", children }: ConsolePanelProps) {
  return (
    <section aria-labelledby={id} className={`${panelClass} ${className}`}>
      <h2 id={id} className={panelTitleClass}>
        {title}
      </h2>
      {children}
    </section>
  );
}
