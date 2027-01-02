"use client";

import { useTranslations } from "next-intl";
import type { CheckDefinition } from "@/ecosystems/living-chronicles/game-state";
import { successChance, type RollPreview } from "@/ecosystems/living-chronicles/lib/console/console-dice";
import { formatSigned as signed, traitLabelFor } from "@/ecosystems/living-chronicles/lib/console/console-labels";
import { useHostConsole } from "./console-context";
import { useDiceReasons } from "./use-dice-reasons";

type RollPreviewSource = {
  sides: number;
  dc: number | null;
  traitKey: string | null;
  check?: CheckDefinition;
  preview: RollPreview | null;
};

/** What the server will add before the die is rolled; the server still does the real math. */
export function RollPreviewLine({ helper }: { helper: RollPreviewSource }) {
  const t = useTranslations("hostConsole.roll");
  const tDice = useTranslations("diceSession.roll");
  const describeReasons = useDiceReasons();
  const { room, locale } = useHostConsole();
  const preview = helper.preview;
  if (!preview) return <p className="text-sm text-muted">{t("scaleDie", { sides: helper.sides })}</p>;

  const trait = traitLabelFor(helper.traitKey, room.game, room.lobby, locale);
  const parts = [trait ? `${trait} ${signed(preview.traitValue)}` : t("noTrait")];
  if (preview.helpBonus) parts.push(t("helpPart", { value: preview.helpBonus }));
  if (preview.standInBonus) parts.push(t("standInPart", { value: preview.standInBonus }));
  if (preview.weaknessPenalty) parts.push(t("weaknessPart", { value: preview.weaknessPenalty }));

  const { bonus, hindrance, strengthAsDie } = preview.plan ?? {};
  const dice = [`d${helper.sides}`, ...(bonus ? [`+d${bonus.sides}`] : []), ...(hindrance ? [`-d${hindrance.sides}`] : [])];
  // The d8 stands for the strength, so its flat "+0" would only confuse.
  if (strengthAsDie) parts.shift();

  return (
    <div className="rounded-xl bg-background/40 px-3 py-2 text-sm">
      <p>
        {dice.join(" ")} {signed(preview.modifier)}
        {parts.length > 0 ? <span className="text-muted"> ({parts.join(", ")})</span> : null}
        {helper.dc !== null ? (
          <span>
            {" "}
            · {t("dcShort", { dc: helper.dc })} ·{" "}
            {t("chance", { value: successChance(helper.dc, preview.modifier, preview.plan) })}
          </span>
        ) : null}
      </p>
      {bonus ? (
        <p className="text-emerald-300">
          {tDice("bonusLine", { sides: bonus.sides, reasons: describeReasons(bonus.reasons) })}
          {strengthAsDie && trait ? ` (${trait})` : ""}
        </p>
      ) : null}
      {hindrance ? (
        <p className="text-amber-300">
          {tDice("hindranceLine", {
            sides: hindrance.sides,
            reasons: describeReasons(hindrance.reasons, helper.check?.requiredTag),
          })}
        </p>
      ) : null}
    </div>
  );
}
