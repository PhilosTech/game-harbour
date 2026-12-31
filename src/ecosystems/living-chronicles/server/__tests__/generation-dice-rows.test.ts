import { describe, expect, it } from "vitest";
import { context, fullDraft } from "@/ecosystems/living-chronicles/generation/draft/__tests__/fixtures";
import { replacedDice } from "@/ecosystems/living-chronicles/generation/draft/replaced-dice";
import type { GameSkeleton } from "@/ecosystems/living-chronicles/generation/types";
import { planDiceSave, type ExistingDice } from "../generation-dice-rows";
import { buildGenerationRows, GenerationInvalidError } from "../generation-rows";

const label = (key: string) => ({ key, labelRu: key, labelEn: key });
const note = { noteRu: "n", noteEn: "n" };

const plain = (): GameSkeleton => fullDraft().skeleton!;

const generated = (): GameSkeleton => ({
  ...plain(),
  skillTags: [label("repair"), label("climbing")],
  heroTags: [{ role: "engineer", tags: ["climbing"] }],
  relations: [
    { roleA: "engineer", roleB: "pilot", kind: "BOND", ...note },
    { roleA: "engineer", roleB: "medic", kind: "CONFLICT", ...note },
  ],
});

const existing: ExistingDice = {
  skills: [
    { id: "s1", ...label("repair") },
    { id: "s2", ...label("talk") },
  ],
  slots: [
    { id: "3", key: "engineer", tags: ["repair"] },
    { id: "1", key: "pilot", tags: ["talk"] },
    { id: "2", key: "medic", tags: [] },
  ],
  relations: [{ slotAId: "1", slotBId: "3", kind: "CONFLICT", ...note }],
};

describe("saving dice data", () => {
  it("maps check and scene fields to rows", () => {
    const skeleton = generated();
    skeleton.scenes[0].isHazardous = true;
    skeleton.scenes[0].checks[0] = { ...skeleton.scenes[0].checks[0], requiredTag: "repair", favoredRole: "engineer" };
    const { scenes } = buildGenerationRows(skeleton, fullDraft().texts, new Map([["engineer", "3"]]));
    expect(scenes[0]).toMatchObject({ isHazardous: true, hiddenTable: [] });
    expect(scenes[0].checks[0]).toMatchObject({ requiredTag: "repair", favoredSlotId: "3" });
  });

  it("replaces skills, hero skills and relations, keeping ids of same keys", () => {
    const plan = planDiceSave("replace", generated(), "EXTENDED", existing);
    expect(plan.skills?.map((skill) => [skill.key, skill.id])).toEqual([
      ["repair", "s1"],
      ["climbing", undefined],
    ]);
    expect(plan.heroTags).toEqual([
      { slotId: "3", tags: ["climbing"] },
      { slotId: "1", tags: [] },
      { slotId: "2", tags: [] },
    ]);
    expect(plan.relations?.map((item) => [item.slotAId, item.slotBId, item.kind])).toEqual([
      ["1", "3", "BOND"],
      ["2", "3", "CONFLICT"],
    ]);
  });

  it("keeps the stored label of a language the answer leaves out", () => {
    const skeleton = generated();
    skeleton.skillTags[0] = { key: "repair", labelRu: "new", labelEn: "" };
    const plan = planDiceSave("replace", skeleton, "EXTENDED", existing);
    expect(plan.skills?.[0]).toMatchObject({ id: "s1", labelRu: "new", labelEn: "repair" });
  });

  it("keeps an existing skill the answer uses without listing", () => {
    const skeleton = generated();
    skeleton.scenes[0].checks[0].requiredTag = "talk";
    const plan = planDiceSave("replace", skeleton, "STANDARD", existing);
    expect(plan.skills?.map((skill) => skill.key)).toEqual(["repair", "climbing", "talk"]);
    expect(plan.relations).toBeNull();
  });

  it("keeps the game's dice data when a v2 answer replaces", () => {
    expect(planDiceSave("replace", plain(), "EXTENDED", existing)).toEqual({
      skills: null,
      heroTags: [],
      relations: null,
    });
    expect(replacedDice(plain(), "EXTENDED")).toEqual({ skills: false, relations: false });
    expect(replacedDice(generated(), "STANDARD")).toEqual({ skills: true, relations: false });
  });

  it("appends without touching what exists", () => {
    const plan = planDiceSave("append", generated(), "EXTENDED", existing);
    expect(plan.skills?.map((skill) => [skill.key, skill.id])).toEqual([
      ["repair", "s1"],
      ["talk", "s2"],
      ["climbing", undefined],
    ]);
    expect(plan.heroTags).toEqual([{ slotId: "3", tags: ["repair", "climbing"] }]);
    expect(plan.relations?.map((item) => [item.slotAId, item.slotBId, item.kind])).toEqual([
      ["1", "3", "CONFLICT"],
      ["2", "3", "CONFLICT"],
    ]);
  });

  it("applies the editor's limits to the merged lists", () => {
    const skeleton = { ...generated(), skillTags: Array.from({ length: 15 }, (_, index) => label(`k_${index}`)) };
    expect(() => planDiceSave("append", skeleton, context.params.level, existing)).toThrow(GenerationInvalidError);
  });
});
