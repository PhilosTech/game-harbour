import type { GenerationLanguage } from "../types";
import { LANGUAGE_SUFFIX, section, type PromptContext } from "./context";

export function buildDataBlock({ gameData, params, t, hasHeroes }: PromptContext): string {
  const pick = (source: object, base: string): string => {
    const record = source as Record<string, string>;
    const values = params.languages.map((language: GenerationLanguage) => record[base + LANGUAGE_SUFFIX[language]]);
    const filled = values.filter(Boolean);
    // The host may have filled only the other language; the data still matters.
    return (filled.length ? filled : [record[`${base}Ru`] || record[`${base}En`]]).filter(Boolean).join(" / ");
  };
  const text = (value: string): string => value.trim() || t("(не задано)", "(not set)");

  const heroes = gameData.heroes.map(
    (hero) =>
      `- \`${hero.key}\`: ${pick(hero, "label")}; ${t("сильная сторона", "strength")}: ${pick(hero, "strength")}; ${t("слабость", "weakness")}: ${pick(hero, "weakness")}`,
  );
  const traits = gameData.traits.map((trait) => `- \`${trait.key}\`: ${pick(trait, "label")}`);

  const skills = gameData.skills.map((skill) => `- \`${skill.key}\`: ${pick(skill, "label")}`);

  return section(t("Данные игры (обязательны к использованию)", "Game data (must be used)"), [
    `${t("Название", "Title")}: ${text(pick(gameData, "title"))}`,
    `${t("Описание", "Description")}: ${text(pick(gameData, "description"))}`,
    `${t("Заметки ведущего об игре", "Host notes about the game")}: ${text(gameData.masterNotes)}`,
    `${t("Сюжет и акценты", "Plot and emphasis")}: ${text(params.plot)}`,
    `${t("Пожелания", "Wishes")}: ${text(params.wishes)}`,
    "",
    hasHeroes
      ? t("Роли героев (ключ: название):", "Hero roles (key: name):")
      : t("Роли героев не заданы.", "No hero roles are set."),
    ...heroes,
    "",
    traits.length
      ? t("Общие характеристики (ключ: название):", "Shared traits (key: name):")
      : t("Общие характеристики не заданы.", "No shared traits are set."),
    ...traits,
    ...(skills.length ? ["", t("Умения, уже заданные в игре (ключ: название):", "Skills the game already has (key: name):"), ...skills] : []),
  ]);
}
