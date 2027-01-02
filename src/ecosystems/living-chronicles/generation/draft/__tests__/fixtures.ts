import { defaultGenerationSettings } from "@/ecosystems/living-chronicles/lib/generation-settings";
import type { ImportContext } from "../../import";
import { emptyDraft, pasteAnswer } from "../state";

export const context: ImportContext = {
  params: { ...defaultGenerationSettings(), endingCount: 2 },
  data: {
    titleRu: "Игра",
    titleEn: "Game",
    descriptionRu: "",
    descriptionEn: "",
    masterNotes: "",
    heroes: [
      {
        key: "engineer",
        labelRu: "Инженер",
        labelEn: "Engineer",
        strengthRu: "Схемы",
        strengthEn: "Circuits",
        weaknessRu: "Спешка",
        weaknessEn: "Haste",
      },
    ],
    traits: [{ key: "languages", labelRu: "Языки", labelEn: "Languages" }],
    skills: [],
  },
  forbiddenWords: [],
};

const both = <N extends string>(name: N, value: string) =>
  ({ [`${name}Ru`]: value, [`${name}En`]: value }) as Record<`${N}Ru` | `${N}En`, string>;
const heat = { variableKey: "heat", op: "add", value: -1 };

const scene = (sceneKey: string) => ({
  sceneKey,
  type: "CHECK",
  titleRu: "Сцена",
  titleEn: "Scene",
  summaryRu: "Кратко",
  summaryEn: "Short",
  focusRoles: ["engineer"],
  tasks: [{ key: "repair", role: "engineer" }],
  checks: [{ group: "roll", task: "repair", ...both("label", "Способ"), mode: "SKILL" as const, die: 20, trait: "languages", dc: 12 }],
  outcomes: [
    { key: "success", group: "roll", ...both("label", "Успех"), match: { result: "success" }, effects: [] },
    { key: "failure", group: "roll", ...both("label", "Провал"), match: { result: "failure" }, effects: [heat] },
  ],
  illustrations: [both("label", "Экран")],
});

export const skeletonAnswer = () => ({
  version: 4,
  pass: "skeleton" as const,
  masterNotes: "Notes",
  variables: [
    {
      key: "heat",
      kind: "COUNTER" as const,
      ...both("label", "Тепло"),
      min: 0,
      max: 6,
      initial: 6,
      visibleToPlayers: true,
    },
  ],
  endings: [
    {
      key: "truth",
      ...both("title", "Правда"),
      priority: 1,
      conditions: [{ variableKey: "heat", op: "gte" as const, value: 5 }],
      isFallback: false,
    },
    { key: "silence", ...both("title", "Тишина"), priority: 2, conditions: [], isFallback: true },
  ],
  scenes: [scene("scene_01"), scene("scene_02")].map((item) => ({ ...item, type: "CHECK" as const })),
});

export const textsAnswer = () => ({
  version: 4,
  pass: "texts",
  scenes: ["scene_01", "scene_02"].map((sceneKey) => ({
    sceneKey,
    ...both("content", "Текст сцены"),
    hostOnlyNotes: "Подсказка",
    tasks: [{ key: "repair", ...both("text", "Задание") }],
    outcomes: ["success", "failure"].map((key) => ({ key, ...both("text", "Переход") })),
  })),
  endings: ["truth", "silence"].map((key) => ({ key, ...both("leaning", "К"), ...both("epilogue", "Эпилог") })),
});

export function fullDraft() {
  const skeleton = pasteAnswer(emptyDraft(), JSON.stringify(skeletonAnswer()), context);
  return pasteAnswer(skeleton, JSON.stringify(textsAnswer()), context);
}
