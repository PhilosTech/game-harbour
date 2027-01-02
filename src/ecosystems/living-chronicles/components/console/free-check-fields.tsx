"use client";

import { useTranslations } from "next-intl";
import { SKILL_DCS, STRENGTH_TRAIT_PREFIX } from "@/ecosystems/living-chronicles/game-state";
import type { RollHelperState } from "@/ecosystems/living-chronicles/hooks/use-roll-helper";
import { traitLabelFor } from "@/ecosystems/living-chronicles/lib/console/console-labels";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import { useHostConsole } from "./console-context";
import { selectClass } from "./console-styles";

export function FreeCheckFields({ helper }: { helper: RollHelperState }) {
  const t = useTranslations("hostConsole.roll");
  const tEditor = useTranslations("gameEditor");
  const { room, locale } = useHostConsole();
  const label = (traitKey: string | null) => traitLabelFor(traitKey, room.game, room.lobby, locale);

  return (
    <div className="grid gap-2 sm:grid-cols-2">
      <label className="block space-y-1 text-sm">
        <span className="text-muted">{t("free.trait")}</span>
        <select
          className={selectClass}
          value={helper.traitKey ?? ""}
          onChange={(event) => helper.setFreeTraitKey(event.target.value || null)}
        >
          <option value="">{t("noTrait")}</option>
          {room.game.traits.map((trait) => (
            <option key={trait.key} value={trait.key}>
              {pickLocalizedGameText(locale, trait.labelRu, trait.labelEn)}
            </option>
          ))}
          {room.game.heroSlots.map((slot) => (
            <option key={slot.key} value={`${STRENGTH_TRAIT_PREFIX}${slot.key}`}>
              {label(`${STRENGTH_TRAIT_PREFIX}${slot.key}`)}
            </option>
          ))}
        </select>
      </label>
      <label className="block space-y-1 text-sm">
        <span className="text-muted">{t("free.dc")}</span>
        <select
          className={selectClass}
          value={helper.dc ?? ""}
          onChange={(event) => helper.setFreeDc(event.target.value ? Number(event.target.value) : null)}
        >
          <option value="">{t("noDc")}</option>
          {SKILL_DCS.map((dc) => (
            <option key={dc} value={dc}>
              {tEditor(`dcLabels.${dc}`, { dc })}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
