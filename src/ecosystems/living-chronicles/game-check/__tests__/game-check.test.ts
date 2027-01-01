import { describe, expect, it } from "vitest";
import { readIsWithoutRoles } from "@/ecosystems/living-chronicles/lib/generation-settings";
import { lostRolesOf } from "@/ecosystems/living-chronicles/server/removed-heroes";
import type { EditorGame } from "@/ecosystems/living-chronicles/types/editor-game";
import en from "../../../../../messages/en.json";
import ru from "../../../../../messages/ru.json";
import { checkGame, playBlockers, promptBlockers } from "../check-game";
import { nextSection, sectionStates } from "../section-states";
import { heroUsage, traitScenes } from "../usage";
import { builtGame, hero, newGame, scene, skill, trait, withSetup } from "./fixtures";

const list = (game: EditorGame) =>
  checkGame(game).map(({ severity, blocks, section, code }) => `${severity}:${blocks}:${section}:${code}`);
const statesOf = (game: EditorGame, isAiSkipped = false) => sectionStates(game, checkGame(game), isAiSkipped);
const savedSettings = { ...newGame().dice, level: "STANDARD" as const };
const check = { heroSlotId: null, favoredSlotId: null, traitKey: null };

describe("whole game check", () => {
  it("has nothing to say about a new or a finished game", () => {
    expect(list(newGame())).toEqual([]);
    expect(list(withSetup({ dice: savedSettings }))).toEqual([]);
    expect(list(builtGame())).toEqual([]);
  });

  it("needs two heroes unless the host chose a game without roles", () => {
    const traits = ["a", "b", "c"].map(trait);
    expect(list(withSetup({ heroSlots: [hero("one")] }))).toEqual(["error:play:heroes:heroes_min"]);
    expect(list(newGame({ traits }))).toEqual(["error:play:heroes:heroes_min"]);
    expect(list(newGame({ traits, isWithoutRoles: true }))).toEqual([]);
  });

  it("does not stop a built game from being played over what only the prompt needs", () => {
    const problems = checkGame(builtGame({ traits: [], dice: { ...savedSettings, skills: "abcdefg".split("").map(skill) } }));
    expect(playBlockers(problems)).toEqual([]);
    expect(promptBlockers(problems).map((item) => item.code)).toEqual(["traits_min", "preflight_too_many_skills"]);
  });

  it("reports what a removed hero left behind, where it is fixed", () => {
    const game = builtGame({
      scenes: [{ ...scene("first", 1, ["one"]), lostRoles: ["three"] }, scene("last", 2, ["two"])],
      addOns: {
        addOns: ["PERSONAL_GOALS"],
        content: {
          goals: [{ role: "three", textRu: "t", textEn: "t", conditions: [] }],
          items: [],
          scenes: [],
        },
      },
    });
    expect(list(game)).toContain("error:play:scenes:scene_lost_roles");
    expect(list(game)).toContain("error:play:addOns:unknown_hero_slot");
  });

  it("sorts stored state errors into their blocks", () => {
    const issue = (path: string) => ({ code: "unknown_variable" as const, path, sceneKey: null });
    const errors = [issue("scenes[0].outcomes[0]"), issue("endings[0]"), issue("relations[0]")];
    const game = builtGame({ gameState: { ...newGame().gameState, errors } });
    expect(checkGame(game).map((item) => item.section)).toEqual(["scenes", "state", "dice"]);
  });

  it("only warns about a hero without tasks and a missing translation", () => {
    const game = builtGame({ heroSlots: [hero("one"), hero("two"), hero("three")] });
    expect(list(game)).toEqual(["warning:play:scenes:role_never_in_focus"]);
  });

  it("has a message for every code of its own", () => {
    for (const code of ["heroes_min", "traits_min", "scene_lost_roles", "role_never_in_focus"]) {
      expect(ru.generation.problems).toHaveProperty(code);
      expect(en.generation.problems).toHaveProperty(code);
    }
  });
});

describe("stages", () => {
  it("opens one stage after another", () => {
    const created = statesOf(newGame());
    expect(created).toMatchObject({ details: "done", heroes: "open", settings: "locked", generate: "locked", scenes: "locked" });
    expect(nextSection(created)).toBe("heroes");
    const filled = statesOf(withSetup());
    expect(filled).toMatchObject({ heroes: "done", settings: "open", generate: "locked" });
    expect(statesOf(withSetup({ dice: savedSettings }))).toMatchObject({ settings: "done", generate: "open", scenes: "locked" });
  });

  it("opens the review when AI is skipped", () => {
    expect(statesOf(withSetup({ dice: savedSettings }), true)).toMatchObject({ scenes: "open", state: "open" });
  });

  it("closes the stages after an error and leads back to it", () => {
    const states = statesOf(withSetup({ heroSlots: [hero("one")], dice: savedSettings }));
    expect(states).toMatchObject({ heroes: "fix", generate: "locked" });
    expect(nextSection(states)).toBe("heroes");
  });

  it("keeps every block of a built game open", () => {
    const states = statesOf(builtGame({ heroSlots: [hero("one")] }));
    expect(Object.values(states)).not.toContain("locked");
    expect(states.heroes).toBe("fix");
    expect(nextSection(statesOf(builtGame()))).toBeNull();
  });
});

describe("links between blocks", () => {
  it("counts what a hero is used in", () => {
    const game = builtGame({
      dice: { ...savedSettings, relations: [{ id: "r", slotAId: "id_one", slotBId: "id_two", kind: "BOND", noteRu: "", noteEn: "" }] },
      addOns: {
        addOns: [],
        content: {
          goals: [{ role: "one", textRu: "", textEn: "", conditions: [] }],
          items: [],
          scenes: [{ sceneKey: "first", echoes: [], twist: null, pair: ["task_one", "task_two"], onlyIf: [] }],
        },
      },
    });
    expect(heroUsage(game, hero("one"))).toEqual({ scenes: 1, pairs: 1, goals: 1, relations: 1 });
    expect(heroUsage(game, { id: undefined })).toEqual({ scenes: 0, pairs: 0, goals: 0, relations: 0 });
    expect(traitScenes(game, "a")).toEqual([]);
  });

  it("finds removed heroes by task, roll, favoured roll and strength", () => {
    const removed = ["a", "b", "c", "d", "e"].map((key) => ({ id: `id_${key}`, key, name: key }));
    const links = {
      tasks: [{ heroSlotId: "id_a" }],
      checks: [
        { ...check, heroSlotId: "id_b" },
        { ...check, favoredSlotId: "id_c" },
        { ...check, traitKey: "strength:d" },
      ],
    };
    expect(lostRolesOf(links, removed)).toEqual(["a", "b", "c", "d"]);
  });

  it("reads the choice to play without roles", () => {
    expect(readIsWithoutRoles({ isWithoutRoles: true }, 0, 0)).toBe(true);
    expect(readIsWithoutRoles({ isWithoutRoles: true }, 2, 0)).toBe(false);
    expect(readIsWithoutRoles({}, 0, 0)).toBe(false);
    expect(readIsWithoutRoles(null, 0, 3)).toBe(true);
  });
});
