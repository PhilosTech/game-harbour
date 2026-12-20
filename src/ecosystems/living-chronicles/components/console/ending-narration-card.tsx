"use client";

import { useTranslations } from "next-intl";
import { buildNarrationAction, narrationIdFor } from "@/ecosystems/living-chronicles/lib/console/console-actions";
import { endingTitle } from "@/ecosystems/living-chronicles/lib/console/console-labels";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import type { HostAction } from "@/session-engine/room-host-action-schema";
import type { RoomEndingDefinition } from "@/session-engine/room-game";
import { useHostConsole } from "./console-context";
import { buttonClass, primaryButtonClass } from "./console-styles";

type EndingNarrationCardProps = {
  ending: RoomEndingDefinition;
  kind: "ending" | "alternative";
  heading?: string;
  note: string | null;
  /** The group's own ending is recorded in the journal the first time it is shown. */
  declareOnShow?: boolean;
};

function joinTitle(title: string, epilogue: string): string {
  return [title, epilogue].filter((part) => part.trim()).join("\n\n");
}

export function EndingNarrationCard({ ending, kind, heading, note, declareOnShow = false }: EndingNarrationCardProps) {
  const t = useTranslations("hostConsole.finale");
  const { room, locale, run, isBusy } = useHostConsole();
  const narrationId = narrationIdFor(kind, ending.key);
  const isShown = room.narrations.some((item) => item.narrationId === narrationId && item.visible);
  const title = endingTitle(ending, locale);
  const epilogue = pickLocalizedGameText(locale, ending.epilogueRu, ending.epilogueEn);

  const toggle = () => {
    const actions: HostAction[] = [];
    if (!isShown && declareOnShow) actions.push({ type: "ending_declared", endingKey: ending.key, manual: false });
    actions.push(
      buildNarrationAction(
        kind,
        narrationId,
        joinTitle(ending.titleRu, ending.epilogueRu),
        joinTitle(ending.titleEn, ending.epilogueEn),
        !isShown,
      ),
    );
    void run(...actions);
  };

  const isOwn = kind === "ending";

  return (
    <article className={`space-y-2 rounded-xl border p-3 ${isOwn ? "border-accent bg-accent/10" : "border-border"}`}>
      {heading ? <p className="text-xs uppercase tracking-wide text-accent">{heading}</p> : null}
      <h4 className="font-semibold">{title}</h4>
      {note ? <p className="text-sm text-muted">{note}</p> : null}
      {isOwn ? (
        <p className="whitespace-pre-wrap text-base leading-relaxed">{epilogue}</p>
      ) : (
        <details>
          <summary className="flex min-h-11 cursor-pointer items-center text-sm text-accent">{t("epilogue")}</summary>
          <p className="whitespace-pre-wrap text-sm leading-relaxed">{epilogue}</p>
        </details>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="button" className={isShown ? buttonClass : primaryButtonClass} disabled={isBusy} onClick={toggle}>
          {isShown ? t("hide") : t("show")}
        </button>
        {!isOwn ? (
          <button
            type="button"
            className={buttonClass}
            disabled={isBusy}
            onClick={() => void run({ type: "ending_declared", endingKey: ending.key, manual: true })}
          >
            {t("declare")}
          </button>
        ) : null}
      </div>
    </article>
  );
}
