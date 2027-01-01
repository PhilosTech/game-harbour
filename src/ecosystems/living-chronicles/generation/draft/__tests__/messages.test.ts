import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import en from "../../../../../../messages/en.json";
import ru from "../../../../../../messages/ru.json";

const ROOT = join(__dirname, "../..");
const FILES = [
  "preflight.ts",
  "import/parse.ts",
  "import/check-skeleton.ts",
  "import/check-texts.ts",
  "import/context.ts",
  "import/forbidden-words.ts",
  "draft/state.ts",
  "../server/generation-rows.ts",
];

describe("import problem messages", () => {
  it("has a text for every code in both languages", () => {
    const codes = FILES.flatMap((file) =>
      [...readFileSync(join(ROOT, file), "utf8").matchAll(/"([a-z][a-z0-9]*(?:_[a-z0-9]+)+)"/g)].map(([, code]) => code),
    );
    for (const messages of [ru, en]) {
      const missing = codes.filter((code) => !(code in messages.generation.problems));
      expect(missing).toEqual([]);
    }
  });
});
