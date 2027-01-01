"use client";

import type { ImportProblem } from "@/ecosystems/living-chronicles/generation/types";
import { useTranslations } from "next-intl";
import { ProblemList } from "./problem-list";

/** What in the saved block would spoil the AI prompt; goes right under the block's save button. */
export function BlockCheck({ problems }: { problems: ImportProblem[] }) {
  const t = useTranslations("generation");
  if (problems.length === 0) return null;
  return (
    <div className="space-y-2">
      <ProblemList problems={problems} sceneKeys={[]} />
      {problems.some((item) => item.severity === "error") ? (
        <p className="text-sm text-muted">{t("blockCheckHint")}</p>
      ) : null}
    </div>
  );
}
