import { checkAddOnContent, type AddOnStory } from "@/ecosystems/living-chronicles/add-ons/check";
import { gameLanguages } from "@/ecosystems/living-chronicles/add-ons/story";
import { toGenerationGameData } from "@/ecosystems/living-chronicles/generation/draft/game-data";
import { problem } from "@/ecosystems/living-chronicles/generation/import/problems";
import { checkSettingsBlock, checkSkillsBlock } from "@/ecosystems/living-chronicles/generation/preflight";
import type { GenerationGameData, ImportProblem } from "@/ecosystems/living-chronicles/generation/types";
import type { EditorGame } from "@/ecosystems/living-chronicles/types/editor-game";
import type { ValidationIssueDto } from "@/ecosystems/living-chronicles/types/game-state-dto";
import { MIN_HEROES, MIN_TRAITS } from "./limits";
import type { SectionId } from "./sections";

export type GameProblem = ImportProblem & {
  section: SectionId;
  /** What an error stops: "play" also stops the AI prompt. */
  blocks: "play" | "prompt";
};

const isError = (item: GameProblem) => item.severity === "error";
export const playBlockers = (problems: GameProblem[]) => problems.filter((item) => isError(item) && item.blocks === "play");
/** Errors in the texts of scenes and endings do not get into the skeleton prompt. */
export const promptBlockers = (problems: GameProblem[]) =>
  problems.filter((item) => isError(item) && ["heroes", "settings", "dice"].includes(item.section));

const savedHeroes = (game: EditorGame) =>
  game.heroSlots.flatMap((slot) => (slot.id && slot.key ? [{ ...slot, id: slot.id, key: slot.key }] : []));

export function toGameData(game: EditorGame): GenerationGameData {
  return toGenerationGameData({ ...game, skills: game.dice.skills, addOns: game.addOns.addOns });
}

export function toAddOnStory(game: EditorGame): AddOnStory {
  return {
    variables: game.gameState.variables,
    endings: game.gameState.endings,
    scenes: game.scenes,
    heroes: savedHeroes(game),
    traitKeys: game.traits.flatMap((trait) => (trait.key ? [trait.key] : [])),
    languages: gameLanguages(game),
  };
}

function checkHeroes({ heroSlots, traits, scenes, isWithoutRoles }: EditorGame): GameProblem[] {
  const isUntouched = heroSlots.length === 0 && traits.length === 0 && scenes.length === 0 && !isWithoutRoles;
  if (isUntouched) return [];
  const problems: GameProblem[] = [];
  if (!isWithoutRoles && heroSlots.length < MIN_HEROES) {
    const values = { actual: heroSlots.length, min: MIN_HEROES };
    problems.push({ ...problem("error", "heroes_min", "", "Too few heroes", values), section: "heroes", blocks: "play" });
  }
  if (traits.length < MIN_TRAITS) {
    const values = { actual: traits.length, min: MIN_TRAITS };
    problems.push({ ...problem("error", "traits_min", "", "Too few traits", values), section: "heroes", blocks: "prompt" });
  }
  return problems;
}

function sectionOfIssue({ path }: ValidationIssueDto): SectionId {
  if (path.startsWith("scenes")) return "scenes";
  return path.startsWith("variables") || path.startsWith("endings") ? "state" : "dice";
}

function checkScenes(game: EditorGame): GameProblem[] {
  const problems: GameProblem[] = game.scenes
    .filter((scene) => scene.lostRoles.length > 0)
    .map((scene) => ({
      ...problem("error", "scene_lost_roles", scene.sceneKey, "Tasks of a removed hero", {
        roles: scene.lostRoles.join(", "),
      }),
      section: "scenes",
      blocks: "play",
    }));
  const owners = new Set(game.scenes.flatMap((scene) => scene.tasks.flatMap((task) => task.heroSlotId ?? [])));
  const idle = owners.size > 0 ? savedHeroes(game).filter((hero) => !owners.has(hero.id)) : [];
  if (idle.length > 0) {
    const roles = idle.map((hero) => hero.labelRu || hero.labelEn).join(", ");
    problems.push({
      ...problem("warning", "role_never_in_focus", "", "Heroes without a task", { roles }),
      section: "scenes",
      blocks: "play",
    });
  }
  return problems;
}

/** Everything that no longer fits together in the saved game, by the block where it is fixed. */
export function checkGame(game: EditorGame): GameProblem[] {
  const data = toGameData(game);
  const inSection = (section: SectionId, blocks: GameProblem["blocks"], problems: ImportProblem[]): GameProblem[] =>
    problems.map((item) => ({ ...item, section, blocks }));
  const content = game.scenes.length > 0 ? checkAddOnContent(game.addOns.content, toAddOnStory(game), game.addOns.addOns) : [];

  return [
    ...checkHeroes(game),
    // Before the settings are saved they are defaults, not the host's choice.
    ...(game.dice.level ? inSection("settings", "prompt", checkSettingsBlock(data, game.generationSettings)) : []),
    ...game.gameState.errors.map(
      (issue): GameProblem => ({
        ...problem("error", issue.code, issue.sceneKey ?? "", issue.path),
        section: sectionOfIssue(issue),
        blocks: "play",
      }),
    ),
    ...checkScenes(game),
    ...inSection("dice", "prompt", checkSkillsBlock(data)),
    ...inSection(
      "addOns",
      "play",
      // A missing translation is worth a look, but the game can be played.
      content.map((item) => (item.code === "text_missing" ? { ...item, severity: "warning" } : item)),
    ),
  ];
}
