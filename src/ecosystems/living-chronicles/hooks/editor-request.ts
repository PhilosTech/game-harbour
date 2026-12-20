import type { ValidationIssueDto } from "@/ecosystems/living-chronicles/types/game-state-dto";

export type EditorRequestResult<T> =
  | { ok: true; data: T }
  | { ok: false; code: string | null; issues: ValidationIssueDto[] };

type ErrorBody = { code?: string; issues?: ValidationIssueDto[] };

/** JSON request to a game editor endpoint; validation issues come back as data, not exceptions. */
export async function sendEditorRequest<T>(
  url: string,
  method: "PUT" | "PATCH",
  body: unknown,
): Promise<EditorRequestResult<T>> {
  try {
    const response = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (response.ok) return { ok: true, data: (await response.json()) as T };
    const error = (await response.json().catch(() => ({}))) as ErrorBody;
    return { ok: false, code: error.code ?? null, issues: error.issues ?? [] };
  } catch {
    return { ok: false, code: null, issues: [] };
  }
}
