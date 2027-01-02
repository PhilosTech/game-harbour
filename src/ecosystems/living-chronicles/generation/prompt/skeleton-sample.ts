import { SCALE_DIE_SIDES_BY_LEVEL, SKILL_DIE_SIDES } from "@/ecosystems/living-chronicles/game-state";
import { GENERATION_FORMAT_VERSION } from "../types";
import type { PromptContext } from "./context";

export function localised(context: PromptContext, base: string, placeholder: string): Record<string, string> {
  return Object.fromEntries(context.fields(base).map((field) => [field, placeholder]));
}

export function buildSkeletonSample(context: PromptContext): object {
  const { t, params, hasHeroes, hasRelations, gameData } = context;
  const label = (placeholder: string) => localised(context, "label", placeholder);
  const num = t("<число>", "<number>");
  const roleKey = t("<ключ роли>", "<role key>");
  const variableKey = (index: number) => t(`<ключ переменной ${index}>`, `<variable key ${index}>`);
  const name = t("<название>", "<name>");
  const button = t("<подпись кнопки>", "<button label>");
  const hasSkill = hasHeroes || gameData.traits.length > 0;
  const outcome = (key: string, group: string, match: object | null, effects: object[]) => ({
    key,
    group,
    ...label(button),
    match,
    effects,
  });
  const add = { variableKey: variableKey(1), op: "add", value: num };
  const set = { variableKey: variableKey(2), op: "set", value: true };
  const group = (index: number) => t(`<группа ${index}>`, `<group ${index}>`);

  const isExtended = params.level === "EXTENDED";
  const skill = t("<ключ умения>", "<skill key>");
  const note = localised(context, "note", t("<причина отношения>", "<reason for the relation>"));
  const hidden = {
    min: num,
    max: num,
    ...localised(context, "text", t("<как меняется обстановка>", "<how the circumstances change>")),
    effects: [add],
  };

  const way = localised(context, "label", t("<способ>", "<way>"));
  const taskKey = (index: number) => t(`<ключ задания ${index}>`, `<task key ${index}>`);

  const skillCheck = {
    group: group(1),
    task: taskKey(1),
    ...way,
    mode: "SKILL",
    die: SKILL_DIE_SIDES,
    trait: t("<ключ характеристики>", "<trait key>"),
    dc: num,
    ...(hasHeroes ? { requiredTag: skill, favoredRole: roleKey } : {}),
  };
  const scaleCheck = {
    group: group(2),
    task: taskKey(1),
    ...way,
    mode: "SCALE",
    die: SCALE_DIE_SIDES_BY_LEVEL[params.level],
    trait: null,
    dc: null,
  };

  return {
    version: GENERATION_FORMAT_VERSION,
    pass: "skeleton",
    masterNotes: t("<заметки ведущему об игре>", "<host notes about the game>"),
    variables: [
      { key: variableKey(1), ...label(name), kind: "COUNTER", min: num, max: num, initial: num, visibleToPlayers: true },
      { key: variableKey(2), ...label(name), kind: "FLAG", initial: false, visibleToPlayers: false },
      {
        key: variableKey(3),
        ...label(name),
        kind: "CHOICE",
        options: [
          { key: t("<ключ варианта 1>", "<option key 1>"), ...label(name) },
          { key: t("<ключ варианта 2>", "<option key 2>"), ...label(name) },
        ],
        initial: t("<ключ варианта 1>", "<option key 1>"),
        visibleToPlayers: true,
      },
    ],
    endings: [
      {
        key: t("<ключ концовки>", "<ending key>"),
        ...localised(context, "title", name),
        priority: num,
        conditions: [{ variableKey: variableKey(1), op: "gte", value: num }],
        isFallback: false,
      },
      {
        key: t("<ключ запасной концовки>", "<fallback ending key>"),
        ...localised(context, "title", name),
        priority: num,
        conditions: [],
        isFallback: true,
      },
    ],
    ...(hasHeroes
      ? { skillTags: [{ key: skill, ...label(name) }], heroTags: [{ role: roleKey, tags: [skill] }] }
      : {}),
    ...(hasRelations
      ? {
          relations: [
            { roleA: t("<ключ роли 1>", "<role key 1>"), roleB: t("<ключ роли 2>", "<role key 2>"), kind: "CONFLICT", ...note },
          ],
        }
      : {}),
    scenes: [
      {
        sceneKey: t("<ключ сцены>", "<scene key>"),
        type: "CHECK",
        ...localised(context, "title", t("<название сцены>", "<scene title>")),
        ...localised(context, "summary", t("<суть сцены в 1-2 строки>", "<scene gist in 1-2 lines>")),
        focusRoles: hasHeroes ? [roleKey] : [],
        tasks: [
          { key: taskKey(1), role: hasHeroes ? roleKey : null },
          { key: taskKey(2), role: null },
        ],
        checks: hasSkill ? [skillCheck, scaleCheck] : [scaleCheck],
        outcomes: [
          ...(hasSkill
            ? [
                outcome(t("<ключ исхода 1>", "<outcome key 1>"), group(1), { result: "success" }, []),
                outcome(t("<ключ исхода 2>", "<outcome key 2>"), group(1), { result: "failure" }, [add]),
              ]
            : []),
          outcome(t("<ключ исхода 3>", "<outcome key 3>"), group(2), { min: num, max: num }, [add]),
          outcome(t("<ключ исхода 4>", "<outcome key 4>"), group(2), { min: num, max: num }, []),
          outcome(t("<ключ исхода 5>", "<outcome key 5>"), taskKey(2), null, [set]),
          outcome(t("<ключ исхода 6>", "<outcome key 6>"), taskKey(2), null, [add]),
        ],
        illustrations: [label(t("<подпись картинки>", "<picture label>"))],
        isHazardous: false,
        ...(hasHeroes ? { hasPersonalEndings: false } : {}),
        ...(isExtended ? { hiddenTable: [hidden] } : {}),
      },
    ],
  };
}
