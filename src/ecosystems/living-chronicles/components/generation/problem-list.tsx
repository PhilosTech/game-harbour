"use client";

import type { ImportProblem } from "@/ecosystems/living-chronicles/generation/types";
import { useTranslations } from "next-intl";

export const sceneAnchor = (sceneKey: string) => `generation-scene-${sceneKey}`;

type ProblemListProps = {
  problems: ImportProblem[];
  sceneKeys: string[];
};

export function ProblemList({ problems, sceneKeys }: ProblemListProps) {
  const t = useTranslations("generation.problems");
  const te = useTranslations("gameEditor");
  if (problems.length === 0) return null;

  const message = ({ code, params }: ImportProblem) => {
    if (t.has(code)) return t(code, params);
    return te.has(`issues.${code}`) ? te(`issues.${code}`) : t("unknown", { code });
  };

  return (
    <div className="space-y-4">
      {(["error", "warning"] as const).map((severity) => {
        const items = problems.filter((item) => item.severity === severity);
        if (items.length === 0) return null;
        const isError = severity === "error";
        return (
          <div
            key={severity}
            role={isError ? "alert" : "status"}
            className={`space-y-2 rounded-xl border p-3 text-sm ${
              isError ? "border-red-900/60 text-red-300" : "border-amber-900/60 text-amber-200"
            }`}
          >
            <p className="font-medium">{t(isError ? "errorsTitle" : "warningsTitle", { count: items.length })}</p>
            <ul className="list-disc space-y-1 pl-5">
              {items.map((item, index) => {
                const sceneKey = sceneKeys.find((key) => item.path === key || item.path.startsWith(`${key}.`));
                return (
                  <li key={`${item.path}-${item.code}-${index}`} className="break-words">
                    {sceneKey ? (
                      <a href={`#${sceneAnchor(sceneKey)}`} className="mr-1 inline-block py-1 underline">
                        {item.path}
                      </a>
                    ) : item.path ? (
                      <span className="mr-1 text-muted">{item.path}</span>
                    ) : null}
                    {message(item)}
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
