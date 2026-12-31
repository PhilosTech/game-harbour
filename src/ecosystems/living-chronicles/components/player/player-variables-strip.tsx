"use client";

import type {
  VariableValue,
  VariableValues,
} from "@/ecosystems/living-chronicles/game-state";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import type { RoomVariableDefinition } from "@/session-engine/room-game";
import { useLocale, useTranslations } from "next-intl";
import { useCounterChanges } from "./use-counter-changes";

type PlayerVariablesStripProps = {
  /** Already filtered to `visibleToPlayers` by the server. */
  definitions: RoomVariableDefinition[];
  values: VariableValues;
  isOnImage: boolean;
};

function formatValue(
  definition: RoomVariableDefinition,
  value: VariableValue,
  locale: string,
  flagLabels: { on: string; off: string },
): string {
  if (definition.kind === "FLAG") {
    return value === true ? flagLabels.on : flagLabels.off;
  }
  if (definition.kind === "CHOICE") {
    const option = definition.options?.find((item) => item.key === value);
    return option
      ? pickLocalizedGameText(locale, option.labelRu, option.labelEn)
      : String(value);
  }
  return definition.maxValue !== null
    ? `${value}/${definition.maxValue}`
    : String(value);
}

export function PlayerVariablesStrip({
  definitions,
  values,
  isOnImage,
}: PlayerVariablesStripProps) {
  const t = useTranslations("playerStage");
  const locale = useLocale();
  const changes = useCounterChanges(values);
  const flagLabels = { on: t("flagOn"), off: t("flagOff") };
  const shown = definitions
    .filter((definition) => definition.key in values)
    .sort((a, b) => a.order - b.order);

  if (shown.length === 0) {
    return null;
  }

  return (
    <section
      aria-label={t("variablesTitle")}
      className="relative z-20 shrink-0 px-4 pb-1"
    >
      <ul className="flex gap-2 overflow-x-auto overscroll-x-contain pb-1 [scrollbar-width:none]">
        {shown.map((definition) => (
          <li
            key={definition.key}
            className={`flex shrink-0 items-baseline gap-1.5 rounded-full border px-3 py-1 text-sm ${
              isOnImage
                ? "border-white/20 bg-black/45 text-white backdrop-blur-sm"
                : "border-border bg-card text-foreground"
            }`}
          >
            <span className={isOnImage ? "text-white/75" : "text-muted"}>
              {pickLocalizedGameText(
                locale,
                definition.labelRu,
                definition.labelEn,
              )}
            </span>
            <span className="font-semibold tabular-nums">
              {formatValue(
                definition,
                values[definition.key],
                locale,
                flagLabels,
              )}
            </span>
            {changes[definition.key] ? (
              <span className="text-xs font-semibold tabular-nums text-accent">
                {changes[definition.key] > 0 ? "+" : ""}
                {changes[definition.key]}
              </span>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
