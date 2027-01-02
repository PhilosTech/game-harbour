"use client";

import { PlayerModal } from "@/components/player/player-modal";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import type { StoryLogEntry } from "@/session-engine/room-events";
import { useLocale, useTranslations } from "next-intl";

type StoryLogModalProps = {
  entries: StoryLogEntry[];
  isOpen: boolean;
  onClose: () => void;
};

/** What the group has learned so far, the latest first. */
export function StoryLogModal({ entries, isOpen, onClose }: StoryLogModalProps) {
  const t = useTranslations("playerStage");
  const locale = useLocale();
  const sceneOrders = [...new Set(entries.map((entry) => entry.sceneOrder))].reverse();

  return (
    <PlayerModal title={t("storyLogTitle")} isOpen={isOpen} onClose={onClose}>
      <div className="space-y-5">
        {sceneOrders.map((order) => (
          <section key={order} className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-accent">{t("storyLogScene", { order })}</h3>
            <ul className="space-y-2">
              {entries
                .filter((entry) => entry.sceneOrder === order)
                .reverse()
                .map((entry) => (
                  <li
                    key={entry.id}
                    className="whitespace-pre-wrap rounded-xl border border-border bg-white/5 px-3 py-2.5 text-base leading-relaxed"
                  >
                    {pickLocalizedGameText(locale, entry.textRu, entry.textEn)}
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </div>
    </PlayerModal>
  );
}
