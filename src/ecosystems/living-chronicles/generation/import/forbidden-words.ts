import type { ImportProblem } from "../types";
import type { ImportContext } from "./context";
import { problem } from "./problems";

export type LocatedText = { path: string; text: string };

const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const wholeWord = (word: string) => new RegExp(`(?<![\\p{L}\\p{N}_])${escape(word)}(?![\\p{L}\\p{N}_])`, "iu");

/** Every string value inside the object, addressed by its field names. */
export function collectTexts(value: unknown, path: string): LocatedText[] {
  if (typeof value === "string") return [{ path, text: value }];
  if (typeof value !== "object" || value === null) return [];
  return Object.entries(value).flatMap(([name, child]) => collectTexts(child, `${path}.${name}`));
}

export function findForbiddenWords(texts: LocatedText[], context: ImportContext): ImportProblem[] {
  const { plot, wishes } = context.params;
  const hostText = collectTexts([context.data, plot, wishes], "host")
    .map((item) => item.text)
    .join("\n");
  const patterns = context.forbiddenWords
    .map((word) => word.trim())
    .filter((word) => word && !wholeWord(word).test(hostText))
    .map((word) => ({ word, pattern: wholeWord(word) }));

  return texts.flatMap(({ path, text }) =>
    patterns
      .filter(({ pattern }) => pattern.test(text))
      .map(({ word }) =>
        problem("warning", "forbidden_word", path, `"${word}" comes from the prompt's examples, replace it`, { word }),
      ),
  );
}
