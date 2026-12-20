"use client";

import { useTranslations } from "next-intl";
import { SKILL_DCS, STRENGTH_TRAIT_PREFIX } from "@/ecosystems/living-chronicles/game-state";
import { FREE_CHECK, type RollHelperState } from "@/ecosystems/living-chronicles/hooks/use-roll-helper";
import { traitLabelFor } from "@/ecosystems/living-chronicles/lib/console/console-labels";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import { useHostConsole } from "./console-context";
import { selectClass } from "./console-styles";

export function RollCheckPicker({ helper }: { helper: RollHelperState }) {
  const t = useTranslations("hostConsole.roll");
  const { room, scene, locale } = useHostConsole();
  const checks = scene?.game?.checks ?? [];
  const label = (traitKey: string | null) => traitLabelFor(traitKey, room.game, room.lobby, locale);

  return (
    <div className="space-y-2">
      <label className="block space-y-1 text-sm">
        <span className="text-muted">{t("check")}</span>
        <select className={selectClass} value={helper.checkId} onChange={(event) => helper.selectCheck(event.target.value)}>
          {checks.map((check) => (
            <option key={check.id} value={check.id}>
              {[
                check.group,
                label(check.traitKey) ?? t("scaleDie", { sides: check.die }),
                check.dc !== null ? t("dcShort", { dc: check.dc }) : null,
              ]
                .filter(Boolean)
                .join(" · ")}
            </option>
          ))}
          <option value={FREE_CHECK}>{t("freeCheck")}</option>
        </select>
      </label>

      {helper.checkId === FREE_CHECK ? (
        <div className="grid gap-2 sm:grid-cols-2">
          <label className="block space-y-1 text-sm">
            <span className="text-muted">{t("trait")}</span>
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
            <span className="text-muted">{t("dc")}</span>
            <select
              className={selectClass}
              value={helper.dc ?? ""}
              onChange={(event) => helper.setFreeDc(event.target.value ? Number(event.target.value) : null)}
            >
              <option value="">{t("noDc")}</option>
              {SKILL_DCS.map((dc) => (
                <option key={dc} value={dc}>
                  {dc}
                </option>
              ))}
            </select>
          </label>
        </div>
      ) : null}
    </div>
  );
}
