"use client";

import { useTranslations } from "next-intl";
import type { RollHelperState } from "@/ecosystems/living-chronicles/hooks/use-roll-helper";
import { formatSigned as signed, traitLabelFor } from "@/ecosystems/living-chronicles/lib/console/console-labels";
import { useHostConsole } from "./console-context";

/** What the server will add before the die is rolled; the server still does the real math. */
export function RollPreviewLine({ helper }: { helper: RollHelperState }) {
  const t = useTranslations("hostConsole.roll");
  const { room, locale } = useHostConsole();
  const preview = helper.preview;
  if (!preview) return <p className="text-sm text-muted">{t("scaleDie", { sides: helper.sides })}</p>;

  const trait = traitLabelFor(helper.traitKey, room.game, room.lobby, locale);
  const parts = [trait ? `${trait} ${signed(preview.traitValue)}` : t("noTrait")];
  if (preview.helpBonus) parts.push(t("helpPart", { value: preview.helpBonus }));
  if (preview.weaknessPenalty) parts.push(t("weaknessPart", { value: preview.weaknessPenalty }));

  return (
    <p className="rounded-xl bg-background/40 p-2 text-sm">
      d{helper.sides} {signed(preview.modifier)}
      <span className="text-muted"> ({parts.join(", ")})</span>
      {helper.dc !== null ? <span> · {t("dcShort", { dc: helper.dc })}</span> : null}
    </p>
  );
}
