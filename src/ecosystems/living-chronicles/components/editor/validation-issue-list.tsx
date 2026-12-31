"use client";

import type { ValidationIssueDto } from "@/ecosystems/living-chronicles/types/game-state-dto";
import { useTranslations } from "next-intl";

const LOCATION_SEGMENTS = ["variables", "endings", "conditions", "checks", "outcomes", "effects"] as const;
type LocationSegment = (typeof LOCATION_SEGMENTS)[number];

const isLocationSegment = (name: string): name is LocationSegment =>
  (LOCATION_SEGMENTS as readonly string[]).includes(name);

const DICE_SEGMENTS = ["skillTags", "heroSlots", "relations", "hiddenTable"] as const;
type DiceSegment = (typeof DICE_SEGMENTS)[number];

const isDiceSegment = (name: string): name is DiceSegment => (DICE_SEGMENTS as readonly string[]).includes(name);

type ValidationIssueListProps = {
  issues: ValidationIssueDto[];
  tone: "error" | "warning";
};

export function ValidationIssueList({ issues, tone }: ValidationIssueListProps) {
  const t = useTranslations("gameEditor");
  const td = useTranslations("diceEditor");
  if (issues.length === 0) return null;

  // "scenes[1].outcomes[0].effects[2]" -> "Scene intro · Outcome 1 · Effect 3"
  const describeLocation = (issue: ValidationIssueDto) => {
    const parts = issue.sceneKey ? [t("location.scene", { key: issue.sceneKey })] : [];
    for (const [, name, index] of issue.path.matchAll(/(\w+)(?:\[(\d+)\])?/g)) {
      if (isDiceSegment(name)) {
        parts.push(
          index === undefined ? td(`locationAll.${name}`) : td(`location.${name}`, { number: Number(index) + 1 }),
        );
      }
      if (!isLocationSegment(name)) continue;
      parts.push(
        index === undefined ? t(`locationAll.${name}`) : t(`location.${name}`, { number: Number(index) + 1 }),
      );
    }
    return parts.join(" · ");
  };

  const isError = tone === "error";
  return (
    <div
      role={isError ? "alert" : "status"}
      className={`space-y-2 rounded-xl border p-3 text-sm ${
        isError ? "border-red-900/60 text-red-300" : "border-amber-900/60 text-amber-200"
      }`}
    >
      <p className="font-medium">{isError ? t("errorsTitle") : t("warningsTitle")}</p>
      <ul className="list-disc space-y-1 pl-5">
        {issues.map((issue, index) => (
          <li key={`${issue.path}-${issue.code}-${index}`}>
            <span className="text-muted">{describeLocation(issue)}: </span>
            {t(`issues.${issue.code}`)}
          </li>
        ))}
      </ul>
    </div>
  );
}
