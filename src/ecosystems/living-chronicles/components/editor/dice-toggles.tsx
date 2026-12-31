"use client";

import { resolveDiceConfig, type DiceConfig, type DifficultyLevel } from "@/ecosystems/living-chronicles/game-state";
import { useTranslations } from "next-intl";
import { smallButtonClass } from "./editor-styles";
import { ToggleField } from "./toggle-field";

const ALL_ON: DiceConfig = { help: true, hindrance: true, strongBonus: true, hiddenEvent: true };
const BASE_ROLES = ["help", "hindrance"] as const;
const EXTENDED_ROLES = ["strongBonus", "hiddenEvent"] as const;

type DiceTogglesProps = {
  config: DiceConfig | null;
  level: DifficultyLevel | null;
  onChange: (config: DiceConfig | null) => void;
};

export function DiceToggles({ config, level, onChange }: DiceTogglesProps) {
  const t = useTranslations("diceEditor");
  const resolved = resolveDiceConfig(config, level);
  const roles = level === "EXTENDED" ? [...BASE_ROLES, ...EXTENDED_ROLES] : BASE_ROLES;

  return (
    <div className="space-y-2">
      <h3 className="text-sm font-medium">{t("diceTitle")}</h3>
      <p className="text-xs text-muted">{t("diceHint")}</p>
      {resolved === null ? (
        <>
          <p className="text-sm">{t("diceOff")}</p>
          <button type="button" onClick={() => onChange(ALL_ON)} className={smallButtonClass}>
            {t("diceEnable")}
          </button>
        </>
      ) : (
        <>
          {roles.map((role) => (
            <ToggleField
              key={role}
              label={t(`roles.${role}.title`)}
              hint={t(`roles.${role}.hint`)}
              isChecked={resolved[role]}
              // The stored values of hidden extended toggles are kept.
              onChange={(isOn) => onChange({ ...(config ?? ALL_ON), [role]: isOn })}
            />
          ))}
          {config ? (
            <button type="button" onClick={() => onChange(null)} className={smallButtonClass}>
              {t("diceReset")}
            </button>
          ) : null}
        </>
      )}
    </div>
  );
}
