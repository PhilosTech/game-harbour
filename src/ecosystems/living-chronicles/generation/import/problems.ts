import type { ImportProblem, ImportSeverity } from "../types";

export function problem(
  severity: ImportSeverity,
  code: string,
  path: string,
  detail: string,
  params?: ImportProblem["params"],
): ImportProblem {
  return params ? { severity, code, path, detail, params } : { severity, code, path, detail };
}

export const hasErrors = (problems: ImportProblem[]) => problems.some((item) => item.severity === "error");
