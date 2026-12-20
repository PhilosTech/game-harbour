"use client";

import { useTranslations } from "next-intl";
import { useHostConsole } from "./console-context";
import { JournalEntryRow } from "./journal-entry-row";

/** Chronology of the session built from its events; scene starts act as headings. */
export function JournalPanel() {
  const t = useTranslations("hostConsole.journal");
  const { room } = useHostConsole();

  if (room.journal.length === 0) return <p className="text-sm text-muted">{t("empty")}</p>;

  return (
    <ol className="max-h-[60vh] divide-y divide-border/60 overflow-y-auto pr-1" aria-label={t("title")}>
      {room.journal.map((entry) =>
        entry.kind === "scene_started" ? (
          <li key={entry.eventId} className="pt-3 text-xs font-semibold uppercase tracking-wide text-accent first:pt-0">
            {t("sceneStarted", { order: entry.sceneOrder })}
          </li>
        ) : (
          <JournalEntryRow key={entry.eventId} entry={entry} />
        ),
      )}
    </ol>
  );
}
