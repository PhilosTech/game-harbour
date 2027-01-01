type ApiResult<T> = { data: T; code: null } | { data: null; code: string };

/** Calls an API route that answers `{ data }` or `{ error, code }`. */
export async function sendJson<T>(
  path: string,
  method: "POST" | "PUT" | "DELETE",
  body?: unknown,
): Promise<ApiResult<T>> {
  try {
    const response = await fetch(path, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const json = (await response.json()) as { data?: T; code?: string };
    return response.ok
      ? { data: json.data as T, code: null }
      : { data: null, code: json.code ?? "UNKNOWN" };
  } catch {
    return { data: null, code: "UNKNOWN" };
  }
}
