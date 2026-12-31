import type { GameStateTemplate, ValidationIssue } from "@/ecosystems/living-chronicles/game-state";
import type { GameSkeleton, GenerationGameData, GenerationParams } from "../types";
import { pairKey } from "./keys";

/** Skills of the answer first (paths are resolved by index), then the game's own. */
export function skillKeys(skeleton: GameSkeleton, data: GenerationGameData): string[] {
  return [...new Set([...skeleton.skillTags, ...data.skills].map((skill) => skill.key))];
}

export function toGameStateTemplate(
  skeleton: GameSkeleton,
  params: GenerationParams,
  data: GenerationGameData,
): GameStateTemplate {
  return {
    level: params.level,
    variables: skeleton.variables.map((variable) => ({
      key: variable.key,
      kind: variable.kind,
      minValue: variable.min,
      maxValue: variable.max,
      initialValue: variable.initial,
      options: variable.options,
    })),
    endings: skeleton.endings.map((ending) => ({
      key: ending.key,
      order: ending.priority,
      conditions: ending.conditions,
      isFallback: ending.isFallback,
    })),
    traitKeys: data.traits.map((trait) => trait.key),
    heroSlots: data.heroes.map((hero) => ({
      id: hero.key,
      key: hero.key,
      tags: skeleton.heroTags.find((item) => item.role === hero.key)?.tags ?? [],
    })),
    skillTags: skillKeys(skeleton, data),
    relations: skeleton.relations.map(({ roleA, roleB, kind }) => ({ slotAId: roleA, slotBId: roleB, kind })),
    scenes: skeleton.scenes.map((scene) => ({
      key: scene.sceneKey,
      checks: scene.checks.map((check, order) => ({
        id: check.group,
        order,
        group: check.group,
        mode: check.mode,
        die: check.die,
        traitKey: check.trait,
        dc: check.dc,
        heroSlotId: null,
        taskKey: check.task,
        requiredTag: check.requiredTag,
        favoredSlotId: check.favoredRole,
      })),
      isHazardous: scene.isHazardous,
      hiddenTable: scene.hiddenTable.length > 0 ? scene.hiddenTable : null,
      outcomes: scene.outcomes.map((outcome, order) => ({
        id: outcome.key,
        order,
        group: outcome.group,
        match: outcome.match,
        effects: outcome.effects,
      })),
    })),
  };
}

/** "scenes[1].outcomes[0].effects[2]" -> "scene_02.outcomes.failure.effects.2". */
export function templatePathToKeys(
  skeleton: GameSkeleton,
  data: GenerationGameData,
  issue: ValidationIssue,
): string {
  const [head, ...rest] = issue.path.split(".").map((part) => {
    const found = /^(\w+)(?:\[(\d+)\])?$/.exec(part);
    return { name: found?.[1] ?? part, index: found?.[2] === undefined ? null : Number(found[2]) };
  });
  if (head.index === null) return head.name;

  if (head.name === "skillTags") return `skillTags.${skillKeys(skeleton, data)[head.index]}`;
  if (head.name === "heroSlots") return `heroTags.${data.heroes[head.index].key}`;
  if (head.name === "relations") return `relations.${pairKey(skeleton.relations[head.index])}`;
  if (head.name === "variables") return `variables.${skeleton.variables[head.index].key}`;
  const scene = head.name === "scenes" ? skeleton.scenes[head.index] : null;
  const parts = [scene ? scene.sceneKey : `endings.${skeleton.endings[head.index].key}`];
  for (const { name, index } of rest) {
    parts.push(name);
    if (index === null) continue;
    if (scene && name === "outcomes") parts.push(scene.outcomes[index].key);
    else if (scene && name === "checks") parts.push(scene.checks[index].group);
    else if (scene && name === "hiddenTable") {
      const { min, max } = scene.hiddenTable[index];
      parts.push(`${min}-${max}`);
    } else parts.push(String(index));
  }
  return parts.join(".");
}
