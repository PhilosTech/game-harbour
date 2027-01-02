"use client";

import { useTranslations } from "next-intl";
import type { VariableValue } from "@/ecosystems/living-chronicles/game-state";
import { formatVariableValue, variableLabel } from "@/ecosystems/living-chronicles/lib/console/console-labels";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import type { RoomVariableDefinition } from "@/session-engine/room-game";
import { useFlagLabels, useHostConsole } from "./console-context";
import { buttonClass, selectClass } from "./console-styles";

/** One variable with its manual fix; every change is a variable_adjusted event in the journal. */
export function VariableControl({ definition }: { definition: RoomVariableDefinition }) {
  const t = useTranslations("hostConsole.state");
  const { room, locale, run, isBusy } = useHostConsole();
  const flags = useFlagLabels();
  const value = room.variables[definition.key];
  const label = variableLabel(definition, definition.key, locale);
  const adjust = (next: VariableValue) => void run({ type: "variable_adjusted", key: definition.key, value: next });

  const header = (
    <p className="flex flex-wrap items-baseline gap-2 text-sm">
      <span className="font-medium">{label}</span>
      <span className="text-base font-semibold">{formatVariableValue(definition, value, locale, flags)}</span>
      {definition.visibleToPlayers ? <span className="text-xs text-muted">{t("visibleToPlayers")}</span> : null}
    </p>
  );

  if (definition.kind === "COUNTER" && typeof value === "number") {
    const { minValue: min, maxValue: max } = definition;
    const percent = min !== null && max !== null && max > min ? ((value - min) / (max - min)) * 100 : null;
    return (
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1">{header}</div>
          <button
            type="button"
            className={`${buttonClass} w-11 px-0`}
            aria-label={t("decrease", { label })}
            disabled={isBusy || (min !== null && value <= min)}
            onClick={() => adjust(value - 1)}
          >
            −
          </button>
          <button
            type="button"
            className={`${buttonClass} w-11 px-0`}
            aria-label={t("increase", { label })}
            disabled={isBusy || (max !== null && value >= max)}
            onClick={() => adjust(value + 1)}
          >
            +
          </button>
        </div>
        {percent !== null ? (
          <div
            role="meter"
            aria-label={label}
            aria-valuemin={min ?? undefined}
            aria-valuemax={max ?? undefined}
            aria-valuenow={value}
            className="h-2 overflow-hidden rounded-full bg-background/60"
          >
            <div className="h-full rounded-full bg-accent" style={{ width: `${percent}%` }} />
          </div>
        ) : null}
      </div>
    );
  }

  if (definition.kind === "FLAG") {
    return (
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">{header}</div>
        <button type="button" className={buttonClass} disabled={isBusy} onClick={() => adjust(value !== true)}>
          {t("toggle")}
        </button>
      </div>
    );
  }

  return (
    <label className="block space-y-1">
      {header}
      <select
        className={selectClass}
        value={typeof value === "string" ? value : ""}
        disabled={isBusy}
        onChange={(event) => adjust(event.target.value)}
      >
        {(definition.options ?? []).map((option) => (
          <option key={option.key} value={option.key}>
            {pickLocalizedGameText(locale, option.labelRu, option.labelEn) || option.key}
          </option>
        ))}
      </select>
    </label>
  );
}
