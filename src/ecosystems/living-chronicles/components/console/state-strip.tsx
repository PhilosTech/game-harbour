"use client";

import { useTranslations } from "next-intl";
import { endingTitle, formatVariableValue, variableLabel } from "@/ecosystems/living-chronicles/lib/console/console-labels";
import { useFlagLabels, useHostConsole } from "./console-context";

/** The game state in one line; the controls are in the tab below. */
export function StateStrip() {
  const t = useTranslations("hostConsole.state");
  const tForecast = useTranslations("hostConsole.forecast");
  const { room, locale } = useHostConsole();
  const flags = useFlagLabels();
  const variables = [...room.game.variables].sort((a, b) => a.order - b.order);
  const leading = room.game.endings.find((ending) => ending.key === room.forecast?.leadingKey);
  if (variables.length === 0) return null;

  return (
    <section
      aria-label={t("title")}
      className="flex flex-wrap items-baseline gap-x-5 gap-y-1 rounded-2xl border border-border bg-card px-4 py-3 text-sm"
    >
      <dl className="flex flex-wrap gap-x-5 gap-y-1">
        {variables.map((definition) => (
          <div key={definition.key} className="flex items-baseline gap-1.5">
            <dt className="text-muted">{variableLabel(definition, definition.key, locale)}</dt>
            <dd className="text-base font-semibold">
              {formatVariableValue(definition, room.variables[definition.key], locale, flags)}
            </dd>
          </div>
        ))}
      </dl>
      {leading ? (
        <p className="text-muted md:ml-auto">
          {tForecast("leading")}: <span className="text-foreground">{endingTitle(leading, locale)}</span>
        </p>
      ) : null}
    </section>
  );
}
