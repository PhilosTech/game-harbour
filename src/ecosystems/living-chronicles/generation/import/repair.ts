import { jsonrepair, JSONRepairError } from "jsonrepair";

export type RepairResult =
  | {
      ok: true;
      value: unknown;
      repaired: boolean;
      truncated: boolean;
      /** The cut fell inside an item of a top-level list, so that item is incomplete. */
      cutInsideItem: boolean;
    }
  | { ok: false; truncated: boolean; line: number; fragment: string };

type Scan = { end: number | null; stack: string[]; inString: boolean };

const DOUBLE_QUOTES = new Set(['"', "“", "”", "„"]);
const STRAIGHT_QUOTE = new Set(['"']);
const SINGLE_QUOTES = new Set(["'", "‘", "’"]);
const FRAGMENT_RADIUS = 40;

/** Walks brackets outside strings and comments to find where the root object ends. */
function scan(text: string): Scan {
  const stack: string[] = [];
  let quotes: Set<string> | null = null;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (quotes) {
      if (char === "\\") index += 1;
      else if (quotes.has(char)) quotes = null;
    } else if (DOUBLE_QUOTES.has(char)) {
      // A string opened with a straight quote may hold typographic ones.
      quotes = char === '"' ? STRAIGHT_QUOTE : DOUBLE_QUOTES;
    } else if (SINGLE_QUOTES.has(char)) {
      quotes = SINGLE_QUOTES;
    } else if (char === "/" && text[index + 1] === "/") {
      const end = text.indexOf("\n", index);
      index = end === -1 ? text.length : end;
    } else if (char === "/" && text[index + 1] === "*") {
      const end = text.indexOf("*/", index + 2);
      index = end === -1 ? text.length : end + 1;
    } else if (char === "{" || char === "[") {
      stack.push(char);
    } else if (char === "}" || char === "]") {
      stack.pop();
      if (stack.length === 0) return { end: index + 1, stack, inString: false };
    }
  }
  return { end: null, stack, inString: quotes !== null };
}

/** Drops the code fence and the chat text around the root object. */
function extractBody(raw: string): { body: string; offset: number } | null {
  const fence = /```[a-z0-9]*[ \t]*\r?\n?/i.exec(raw);
  let from = 0;
  let to = raw.length;
  if (fence) {
    const start = fence.index + fence[0].length;
    const close = raw.indexOf("```", start);
    const end = close === -1 ? raw.length : close;
    if (raw.slice(start, end).includes("{")) {
      from = start;
      to = end;
    }
  }
  const brace = raw.indexOf("{", from);
  if (brace === -1 || brace >= to) return null;
  return { body: raw.slice(brace, to).trimEnd(), offset: brace };
}

function locate(raw: string, position: number) {
  const index = Math.max(0, Math.min(position, raw.length));
  const before = raw.slice(0, index);
  const lineStart = before.lastIndexOf("\n") + 1;
  const lineEnd = raw.indexOf("\n", index);
  const from = Math.max(lineStart, index - FRAGMENT_RADIUS);
  const to = Math.min(lineEnd === -1 ? raw.length : lineEnd, index + FRAGMENT_RADIUS);
  return { line: before.split("\n").length, fragment: raw.slice(from, to).trim() };
}

export function repairJson(raw: string): RepairResult {
  const extracted = extractBody(raw);
  if (!extracted) return { ok: false, truncated: false, ...locate(raw, 0) };

  const { offset } = extracted;
  let { body } = extracted;
  const { end, stack, inString } = scan(body);
  // Data after the closing brace means a stray bracket: keep it so the failure is reported.
  if (end !== null && !body.slice(end).includes('":')) body = body.slice(0, end);

  const truncated = end === null && (inString || stack.length > 0);
  const cutInsideItem = truncated && stack[1] === "[" && stack.length >= 3;

  try {
    return { ok: true, value: JSON.parse(body), repaired: false, truncated: false, cutInsideItem: false };
  } catch {
    // Falls through to the repair.
  }

  try {
    const value: unknown = JSON.parse(jsonrepair(body));
    if (typeof value !== "object" || value === null || Array.isArray(value)) {
      return { ok: false, truncated, ...locate(raw, offset + (end ?? body.length)) };
    }
    return { ok: true, value, repaired: true, truncated, cutInsideItem };
  } catch (error) {
    const position = error instanceof JSONRepairError ? error.position : 0;
    return { ok: false, truncated, ...locate(raw, offset + position) };
  }
}
