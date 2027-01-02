"use client";

import { useTranslations } from "next-intl";
import { heroSlotLabel } from "@/ecosystems/living-chronicles/lib/console/console-labels";
import { taskPhase, type ConsoleTask } from "@/ecosystems/living-chronicles/lib/console/console-tasks";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import { useHostConsole } from "./console-context";
import { badgeClass } from "./console-styles";

type TaskCardHeaderProps = {
  item: ConsoleTask;
  bodyId: string;
  isOpen: boolean;
  onToggle: () => void;
};

/** The line that stays when the card is closed: which task, whose, how it stands. */
export function TaskCardHeader({ item, bodyId, isOpen, onToggle }: TaskCardHeaderProps) {
  const t = useTranslations("hostConsole.tasks");
  const { room, scene, locale, skippedGroups, unseenRollIds } = useHostConsole();
  const { task, settled, lastRoll } = item;
  const number = (scene?.scene.tasks.findIndex((other) => other.id === task?.id) ?? -1) + 1;
  const heroLabel = heroSlotLabel(task?.heroSlotId ?? null, room.lobby, locale);
  const phase = taskPhase(item, room, skippedGroups);
  const isOnPhones = room.activeScene?.visibleTasks.some((visible) => visible.id === task?.id) ?? false;
  const applied = settled?.outcomes.find((outcome) => outcome.id === settled.applied?.outcomeId);
  const isRolling = lastRoll !== null && unseenRollIds.includes(lastRoll.check.requestId);
  // Another outcome applied by hand, or a success bought at a price, is not a failure any more.
  const isFailed = lastRoll?.check.success === false && lastRoll.check.suggestedOutcomeId === applied?.id;

  return (
    <button
      type="button"
      aria-expanded={isOpen}
      aria-controls={bodyId}
      onClick={onToggle}
      className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg text-left text-xs hover:text-accent focus-visible:outline-2 focus-visible:outline-accent"
    >
      <span className="flex min-w-0 flex-wrap items-center gap-2">
        {number > 0 ? <span className="text-sm font-semibold">{t("number", { number })}</span> : null}
        <span className={`${badgeClass} bg-accent/15 font-medium text-accent`}>
          {heroLabel ? t("forHero", { hero: heroLabel }) : item.ways.length > 0 ? t("forAnyone") : t("group")}
        </span>
        {phase === "settled" ? (
          isRolling ? null : (
            <span className={isFailed ? "text-red-300" : "text-emerald-300"}>
              {isFailed ? "✗" : "✓"} {applied ? pickLocalizedGameText(locale, applied.labelRu, applied.labelEn) : t("done")}
            </span>
          )
        ) : phase === "skipped" ? (
          <span className="text-muted">{t("skippedShort")}</span>
        ) : isOnPhones ? (
          <span className="text-muted">{t("visible")}</span>
        ) : null}
      </span>
      <span className="flex shrink-0 items-center gap-1.5 text-muted">
        {isOpen ? t("close") : t("open")}
        <span aria-hidden className={`inline-block transition-transform ${isOpen ? "" : "rotate-180"}`}>
          ⌃
        </span>
      </span>
    </button>
  );
}
