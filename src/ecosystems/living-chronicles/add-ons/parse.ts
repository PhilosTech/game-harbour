import { problem } from "@/ecosystems/living-chronicles/generation/import/problems";
import { repairJson } from "@/ecosystems/living-chronicles/generation/import/repair";
import type { ImportProblem } from "@/ecosystems/living-chronicles/generation/types";
import { addOnContentSchema } from "./schema";
import type { AddOnContent } from "./types";

/** Reads the AI answer; nothing is taken from an answer that was cut short or does not fit the format. */
export function parseAddOnAnswer(raw: string): { content: AddOnContent } | { problems: ImportProblem[] } {
  const json = repairJson(raw);
  if (json.truncated) return { problems: [problem("error", "answer_truncated", "", "The answer was cut short")] };
  if (!json.ok) {
    const { line, fragment } = json;
    return { problems: [problem("error", "json_invalid", "", `Broken JSON at line ${line}: ${fragment}`, { line, fragment })] };
  }
  const parsed = addOnContentSchema.safeParse(json.value);
  if (!parsed.success) {
    return {
      problems: parsed.error.issues.map((issue) => problem("error", "schema_invalid", issue.path.join("."), issue.message)),
    };
  }
  const { goals, items, scenes } = parsed.data;
  // Another answer pasted here by mistake passes the schema with every list empty.
  if (goals.length + items.length + scenes.length === 0) {
    return { problems: [problem("error", "add_ons_empty", "", "The answer has no goals, items or scenes")] };
  }
  return { content: parsed.data };
}
