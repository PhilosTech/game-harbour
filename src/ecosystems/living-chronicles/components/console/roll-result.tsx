"use client";

import { useTranslations } from "next-intl";
import type { CheckRoll } from "@/ecosystems/living-chronicles/game-state";
import { formatSigned as signed, playerLabel } from "@/ecosystems/living-chronicles/lib/console/console-labels";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import { findSceneGameData } from "@/session-engine/room-game";
import { useHostConsole } from "./console-context";
import { useDiceReasons } from "./use-dice-reasons";

/** "d20 = 9, +5 Tech, +2 help = 16 vs 12 - success": the full numbers, host only. */
export function useRollBreakdown() {
  const t = useTranslations("hostConsole.roll");
  const describeReasons = useDiceReasons();
  const { room } = useHostConsole();
  // A roll does not keep its check id: name the skill only when the group needs exactly one.
  const requiredTagOf = (check: CheckRoll) => {
    const checks = findSceneGameData(room.game, check.sceneKey)?.checks ?? [];
    const tags = new Set(checks.flatMap((item) => (item.group === check.group && item.requiredTag ? [item.requiredTag] : [])));
    return tags.size === 1 ? [...tags][0] : null;
  };

  return (check: CheckRoll): string => {
    const parts = [t("natural", { sides: check.sides, value: check.natural })];
    const { bonus, hindrance } = check;
    if (!bonus && !hindrance && check.modifier === 0 && check.dc === null) return parts[0];
    const isStrengthDie = bonus?.reasons.includes("strength") ?? false;
    if (check.traitLabel && !isStrengthDie) parts.push(`${signed(check.traitValue)} ${check.traitLabel}`);
    if (bonus) {
      const label = isStrengthDie && check.traitLabel ? ` ${check.traitLabel}` : "";
      parts.push(`+d${bonus.sides} = ${bonus.value}${label} (${describeReasons(bonus.reasons)})`);
    }
    if (hindrance) {
      const reasons = describeReasons(hindrance.reasons, requiredTagOf(check));
      parts.push(`-d${hindrance.sides} = ${hindrance.value} (${reasons})`);
    }
    if (check.helpBonus) parts.push(t("helpPart", { value: check.helpBonus }));
    if (check.weaknessPenalty) parts.push(t("weaknessPart", { value: check.weaknessPenalty }));
    const total = check.dc !== null ? t("totalVsDc", { total: check.total, dc: check.dc }) : t("total", { total: check.total });
    const verdict = check.success === null ? "" : ` - ${check.success ? t("success") : t("failure")}`;
    return `${parts.join(", ")} ${total}${verdict}`;
  };
}

/** Rolls of the active scene, newest first, so per-hero checks read as a list. */
export function RollResults() {
  const t = useTranslations("hostConsole.roll");
  const { room, scene, locale } = useHostConsole();
  const breakdown = useRollBreakdown();
  const rolls = [...(scene?.rolls ?? [])].reverse();
  if (rolls.length === 0) return null;

  const outcomeLabel = (id: string | null) => {
    const outcome = scene?.game?.outcomes.find((item) => item.id === id);
    return outcome ? pickLocalizedGameText(locale, outcome.labelRu, outcome.labelEn) : null;
  };

  return (
    <div className="space-y-2" aria-live="polite">
      <h3 className="text-sm text-muted">{t("rollsInScene")}</h3>
      <ul className="space-y-2">
        {rolls.map(({ eventId, check }, index) => {
          const suggestion = outcomeLabel(check.suggestedOutcomeId);
          const tone =
            check.success === true ? "border-emerald-500/60" : check.success === false ? "border-red-500/60" : "border-border";
          return (
            <li key={eventId} className={`rounded-xl border p-3 text-sm ${tone} ${index === 0 ? "bg-background/40" : "opacity-80"}`}>
              <p className="text-muted">
                {playerLabel(room.players.find((player) => player.id === check.playerId), locale)}
                {check.group ? ` · ${check.group}` : ""}
              </p>
              <p className={index === 0 ? "text-base font-semibold" : ""}>{breakdown(check)}</p>
              {suggestion ? <p className="text-accent">{t("suggested", { label: suggestion })}</p> : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
