import { describe, expect, it } from "vitest";
import type { EditorSceneDto, GameVariableDto } from "@/ecosystems/living-chronicles/types/game-state-dto";
import { checkAddOnContent, type AddOnStory } from "../check";
import { addOnsToRequest, mergeAddOnContent } from "../content";
import { parseAddOnAnswer } from "../parse";
import { readAddOns } from "../schema";
import { ADD_ONS, EMPTY_SCENE_ADD_ONS, type AddOnContent, type SceneAddOns } from "../types";

const flag: GameVariableDto = {
  id: "v1",
  key: "is_open",
  labelRu: "",
  labelEn: "",
  kind: "FLAG",
  minValue: null,
  maxValue: null,
  initialValue: false,
  options: [],
  visibleToPlayers: false,
};
const task = (sceneKey: string, name: string, heroSlotId: string) => ({
  id: `${sceneKey}-${name}`,
  order: 1,
  key: name,
  textRu: "",
  textEn: "",
  heroSlotId,
});
const check = (name: string) => ({
  id: name,
  group: name,
  mode: "SKILL" as const,
  die: 20,
  traitKey: null,
  dc: 12,
  heroSlotId: null,
  requiredTag: null,
  favoredSlotId: null,
  taskKey: name,
  labelRu: "",
  labelEn: "",
});
const scenes = ["one", "two", "three", "four"].map(
  (sceneKey, index): EditorSceneDto => ({
    id: sceneKey,
    sceneKey,
    order: index + 1,
    type: "STORY",
    titleRu: "",
    titleEn: "",
    contentRu: "",
    contentEn: "",
    hostOnlyNotes: null,
    imageUrl: null,
    tasks: [task(sceneKey, "a", "h1"), task(sceneKey, "b", "h2")],
    illustrations: [],
    checks: [check("a"), check("b")],
    outcomes: [],
    isHazardous: false,
    hasPersonalEndings: false,
    hiddenTable: null,
    lostRoles: [],
  }),
);
const story: AddOnStory = {
  variables: [flag],
  endings: [],
  scenes,
  heroes: [
    { id: "h1", key: "role_a" },
    { id: "h2", key: "role_b" },
  ],
  traitKeys: ["trait_a"],
  languages: ["ru", "en"],
};

const texts = { textRu: "R", textEn: "E" };
const when = (value: boolean) => [{ variableKey: "is_open", op: "eq" as const, value }];
const content = (byScene: Record<string, Partial<SceneAddOns>>, game: Partial<AddOnContent> = {}): AddOnContent => ({
  goals: [],
  items: [],
  ...game,
  scenes: Object.entries(byScene).map(([sceneKey, scene]) => ({ ...EMPTY_SCENE_ADD_ONS, ...scene, sceneKey })),
});
const codes = (value: AddOnContent) => checkAddOnContent(value, story, [...ADD_ONS]).map((item) => item.code);

const twist = { ...texts, effects: [], harderTrait: "trait_a", easierTrait: null };
const goals = ["role_a", "role_b"].map((role) => ({ role, ...texts, conditions: when(true) }));
const valid = content(
  { two: { echoes: [{ ...texts, conditions: when(true) }], twist, onlyIf: when(true) }, three: { pair: ["a", "b"], onlyIf: when(false) } },
  { goals, items: [{ key: "thing", labelRu: "R", labelEn: "E", sceneKey: "one", taskKey: "a" }] },
);

describe("checking add-on content", () => {
  it("accepts valid content", () => {
    expect(checkAddOnContent(valid, story, [...ADD_ONS])).toEqual([]);
  });

  it.each([
    ["add_on_scene_unknown", content({ nowhere: { twist } })],
    ["echoes_too_many", content({ two: { echoes: Array.from({ length: 3 }, () => ({ ...texts, conditions: when(true) })) } })],
    ["add_on_conditions_missing", content({ two: { echoes: [{ ...texts, conditions: [] }] } })],
    ["unknown_variable", content({ two: { echoes: [{ ...texts, conditions: [{ variableKey: "x", op: "eq", value: 1 }] }] } })],
    ["condition_op_invalid", content({ two: { echoes: [{ ...texts, conditions: [{ variableKey: "is_open", op: "gte", value: 1 }] }] } })],
    ["add_on_non_counter", content({ two: { twist: { ...twist, effects: [{ variableKey: "is_open", op: "add", value: 1 }] } } })],
    ["text_missing", content({ two: { twist: { ...twist, textEn: "" } } })],
    ["unknown_trait", content({ two: { twist: { ...twist, harderTrait: "x" } } })],
    ["twist_same_trait", content({ two: { twist: { ...twist, easierTrait: "trait_a" } } })],
    ["twist_changes_nothing", content({ two: { twist: { ...twist, harderTrait: null } } })],
    ["twist_not_in_middle", content({ four: { twist } })],
    ["twist_too_many", content({ two: { twist }, three: { twist } })],
    ["pair_invalid", content({ two: { pair: ["a", "a"] } })],
    ["branch_not_paired", content({ two: { onlyIf: when(true) } })],
    ["branch_not_paired", content({ one: { onlyIf: when(true) }, two: { onlyIf: when(false) } })],
    ["branch_not_either_or", content({ two: { onlyIf: when(true) }, three: { onlyIf: when(true) } })],
    ["unknown_hero_slot", content({}, { goals: [...goals, { ...goals[0], role: "x" }] })],
    ["goal_duplicate", content({}, { goals: [...goals, goals[0]] })],
    ["goal_missing", content({}, { goals: [goals[0]] })],
    ["item_task_invalid", content({}, { items: [{ ...valid.items[0], taskKey: "x" }] })],
    ["item_too_late", content({}, { items: [{ ...valid.items[0], sceneKey: "four" }] })],
    ["item_duplicate", content({}, { items: [valid.items[0], valid.items[0]] })],
  ])("reports %s", (code, value) => {
    expect(codes(value)).toContain(code);
  });

  it("ignores content of add-ons that are off", () => {
    expect(checkAddOnContent(content({ nowhere: { twist } }), story, ["ECHOES"])).toEqual([]);
  });
});

describe("AI answers", () => {
  it("replaces only the add-ons the answer is about", () => {
    const merged = mergeAddOnContent(valid, content({ three: { twist } }), [...ADD_ONS]);
    expect(merged.scenes.map((scene) => [scene.sceneKey, scene.twist !== null, scene.onlyIf.length])).toEqual([
      ["two", false, 1],
      ["three", true, 1],
    ]);
    expect(merged.goals).toBe(valid.goals);
    expect(mergeAddOnContent(valid, content({}, { goals: [goals[0]] }), ["TWIST"]).goals).toBe(valid.goals);
  });

  it("asks for what is still empty, then for everything", () => {
    expect(addOnsToRequest(content({ two: { twist } }), ["TWIST", "ITEMS", "PHONE_HELP"])).toEqual(["ITEMS"]);
    expect(addOnsToRequest(content({ two: { twist } }), ["TWIST"])).toEqual(["TWIST"]);
  });

  it("reads an answer and rejects a broken, cut or foreign one", () => {
    const { goals: read } = valid;
    expect(parseAddOnAnswer("```json\n" + JSON.stringify({ goals: read }) + "\n```")).toMatchObject({ content: { goals: read, scenes: [] } });
    expect(parseAddOnAnswer("no json")).toHaveProperty("problems");
    expect(parseAddOnAnswer('{"goals":[{"role":"a","textRu":"R')).toMatchObject({ problems: [{ code: "answer_truncated" }] });
    expect(parseAddOnAnswer('{"version":4}')).toMatchObject({ problems: [{ code: "add_ons_empty" }] });
    expect(parseAddOnAnswer('{"goals":[{"role":5}]}')).toMatchObject({ problems: [{ code: "schema_invalid", path: "goals.0.role" }] });
  });

  it("reads stored add-ons and drops unknown names", () => {
    expect(readAddOns({ addOns: ["ITEMS", "x", "PHONE_HELP"] })).toEqual(["PHONE_HELP", "ITEMS"]);
    expect(readAddOns(null)).toEqual([]);
  });
});
