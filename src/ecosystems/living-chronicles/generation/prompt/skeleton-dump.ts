import type { GameSkeleton } from "../types";
import { LANGUAGE_SUFFIX, type PromptContext } from "./context";

/** The approved skeleton without the fields of languages the game does not use. */
export function dumpSkeleton({ params }: PromptContext, skeleton: GameSkeleton): string {
  const unused = Object.entries(LANGUAGE_SUFFIX)
    .filter(([language]) => !params.languages.some((used) => used === language))
    .map(([, suffix]) => suffix);
  const hidden = params.level === "EXTENDED" ? [] : ["relations", "hiddenTable"];
  const json = JSON.stringify(skeleton, (key, value: unknown) =>
    hidden.includes(key) || unused.some((suffix) => key.endsWith(suffix)) ? undefined : value,
  );
  return ["```json", json, "```"].join("\n");
}
