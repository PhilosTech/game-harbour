import { CONTENT_ADD_ONS, EMPTY_SCENE_ADD_ONS, type AddOn, type AddOnContent, type SceneAddOns } from "./types";

export type ContentAddOn = (typeof CONTENT_ADD_ONS)[number];

type SceneField = keyof SceneAddOns;
type GameField = "goals" | "items";

const FIELD: Record<ContentAddOn, SceneField | GameField> = {
  PAIR_TASKS: "pair",
  ECHOES: "echoes",
  TWIST: "twist",
  PERSONAL_GOALS: "goals",
  ITEMS: "items",
  BRANCHES: "onlyIf",
};

const isGameField = (field: SceneField | GameField): field is GameField => field === "goals" || field === "items";
const isFilled = (value: unknown) => (Array.isArray(value) ? value.length > 0 : value !== null);

export function hasContentFor(content: AddOnContent, addOn: ContentAddOn): boolean {
  const field = FIELD[addOn];
  return isGameField(field) ? content[field].length > 0 : content.scenes.some((scene) => isFilled(scene[field]));
}

export const enabledContentAddOns = (addOns: AddOn[]) => CONTENT_ADD_ONS.filter((addOn) => addOns.includes(addOn));

/** What to ask AI for: enabled add-ons without content, or all of them once every one is filled. */
export function addOnsToRequest(content: AddOnContent, addOns: AddOn[]): ContentAddOn[] {
  const enabled = enabledContentAddOns(addOns);
  const empty = enabled.filter((addOn) => !hasContentFor(content, addOn));
  return empty.length > 0 ? empty : enabled;
}

/** The answer replaces an enabled add-on as a whole; one it says nothing about stays as it was. */
export function mergeAddOnContent(current: AddOnContent, answer: AddOnContent, addOns: AddOn[]): AddOnContent {
  const replaced = enabledContentAddOns(addOns).filter((addOn) => hasContentFor(answer, addOn));
  const sceneFields = replaced.map((addOn) => FIELD[addOn]).filter((field): field is SceneField => !isGameField(field));
  const sceneKeys = [...new Set([...current.scenes, ...answer.scenes].map((scene) => scene.sceneKey))];
  return {
    goals: replaced.includes("PERSONAL_GOALS") ? answer.goals : current.goals,
    items: replaced.includes("ITEMS") ? answer.items : current.items,
    scenes: sceneKeys.map((sceneKey) => {
      const old = current.scenes.find((scene) => scene.sceneKey === sceneKey) ?? EMPTY_SCENE_ADD_ONS;
      const next = answer.scenes.find((scene) => scene.sceneKey === sceneKey) ?? EMPTY_SCENE_ADD_ONS;
      const changes = Object.fromEntries(sceneFields.map((field) => [field, next[field]])) as Partial<SceneAddOns>;
      return { ...old, ...changes, sceneKey };
    }),
  };
}

/** Content of the enabled add-ons only: what is checked and shown. */
export function keepEnabledContent(content: AddOnContent, addOns: AddOn[]): AddOnContent {
  const isOn = (addOn: AddOn) => addOns.includes(addOn);
  return {
    goals: isOn("PERSONAL_GOALS") ? content.goals : [],
    items: isOn("ITEMS") ? content.items : [],
    scenes: content.scenes.map((scene) => ({
      sceneKey: scene.sceneKey,
      echoes: isOn("ECHOES") ? scene.echoes : [],
      twist: isOn("TWIST") ? scene.twist : null,
      pair: isOn("PAIR_TASKS") ? scene.pair : [],
      onlyIf: isOn("BRANCHES") ? scene.onlyIf : [],
    })),
  };
}
