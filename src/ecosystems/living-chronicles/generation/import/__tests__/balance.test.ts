import { describe, expect, it } from "vitest";
import { balanceWarnings, mergeSkeleton, type SkeletonPatch } from "..";
import { simulateGames } from "../balance";
import { toGameStateTemplate } from "../template";
import { context, skeletonAnswer } from "./fixtures";

const label = (text: string) => ({ labelRu: text, labelEn: text });
const effect = (variableKey: string, op: "add" | "set", value: number | boolean) => ({ variableKey, op, value });

/** Two endings decided by the last choice; `keep` needs `heat` >= `needed`. */
function game(needed: number, loss = -1) {
  const answer = skeletonAnswer();
  const scenes = answer.scenes.map((scene, index) => ({
    ...scene,
    outcomes: [
      ...scene.outcomes
        .filter((outcome) => outcome.group !== "choice")
        .map((outcome) => (outcome.key === "failure" ? { ...outcome, effects: [effect("heat", "add", loss)] } : outcome)),
      ...(index === answer.scenes.length - 1
        ? [
            { key: "call", group: "choice", ...label("call"), match: null, effects: [effect("called", "set", true)] },
            { key: "leave", group: "choice", ...label("leave"), match: null, effects: [effect("called", "set", false)] },
          ]
        : []),
    ],
  }));
  const [first, ...rest] = answer.endings;
  const conditions = [
    { variableKey: "called", op: "eq", value: true },
    { variableKey: "heat", op: "gte", value: needed },
  ];
  return { ...answer, scenes, endings: [{ ...first, conditions }, ...rest] };
}

const codes = (answer: object) =>
  balanceWarnings(mergeSkeleton(null, answer as SkeletonPatch), context()).map((item) => `${item.code} ${item.path}`);

describe("balance of a skeleton", () => {
  it("accepts a game whose last choice decides the ending", () => {
    expect(codes(game(2))).toEqual([]);
  });

  it("reports an ending the group can hardly get and a choice without weight", () => {
    const found = codes(game(6));
    expect(found).toContain("ending_rare endings.saved");
    expect(found.some((item) => item.startsWith("final_choice_ignored"))).toBe(true);
  });

  it("reports a counter that runs out", () => {
    expect(codes(game(1, -4))).toContain("counter_exhausted variables.heat");
  });

  it("reports a variable that always ends the same", () => {
    const answer = game(2);
    const always = answer.scenes.map((scene) => ({
      ...scene,
      outcomes: scene.outcomes.map((outcome) =>
        outcome.group === "choice" ? { ...outcome, effects: [effect("called", "set", true)] } : outcome,
      ),
    }));
    expect(codes({ ...answer, scenes: always })).toContain("variable_constant variables.called");
  });

  it("counts a flat strength on the standard level and stand-ins for free roles", () => {
    const skeleton = mergeSkeleton(null, game(2) as object as SkeletonPatch);
    const { params, data } = context();
    const shareOf = (level: "STANDARD" | "EXTENDED", players?: number) => {
      const template = toGameStateTemplate(skeleton, { ...params, level }, data);
      const taskRoles = new Map(
        skeleton.scenes.flatMap((scene) => scene.tasks.map((task) => [`${scene.sceneKey}/${task.key}`, data.heroes[0].key])),
      );
      const { finals } = simulateGames(template, { players, taskRoles });
      return finals.reduce((sum, values) => sum + Number(values.heat), 0) / finals.length;
    };
    expect(shareOf("STANDARD")).not.toBe(shareOf("STANDARD", 0));
    expect(shareOf("STANDARD", data.heroes.length)).toBeGreaterThan(0);
  });

  it("gives the same warnings every time", () => {
    expect(codes(game(5))).toEqual(codes(game(5)));
  });
});
