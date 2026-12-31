/** Pure part of saving the dice data of a generated game. */
import { z } from "zod";
import { replacedDice } from "@/ecosystems/living-chronicles/generation/draft/replaced-dice";
import { problem } from "@/ecosystems/living-chronicles/generation/import/problems";
import type { GameSkeleton } from "@/ecosystems/living-chronicles/generation/types";
import type { DifficultyLevel } from "@/ecosystems/living-chronicles/game-state";
import { normalisePair } from "./dice-rows";
import { gameDiceInputSchema, type GameDiceInput } from "./game-state-schemas";
import { GenerationInvalidError } from "./generation-rows";

type Skill = { id?: string; key: string; labelRu: string; labelEn: string };

export type ExistingDice = {
  skills: Required<Skill>[];
  slots: { id: string; key: string | null; tags: string[] }[];
  relations: GameDiceInput["relations"];
};

/** null and unlisted slots stay as stored. */
export type DicePlan = {
  skills: GameDiceInput["skills"] | null;
  heroTags: GameDiceInput["heroTags"];
  relations: GameDiceInput["relations"] | null;
};

const EMPTY: ExistingDice = { skills: [], slots: [], relations: [] };

function planSkills(isReplace: boolean, skeleton: GameSkeleton, existing: ExistingDice): Skill[] {
  if (!isReplace) {
    const taken = new Set(existing.skills.map((skill) => skill.key));
    return [...existing.skills, ...skeleton.skillTags.filter((skill) => !taken.has(skill.key))];
  }
  const stored = new Map(existing.skills.map((skill) => [skill.key, skill]));
  const listed = new Set(skeleton.skillTags.map((skill) => skill.key));
  // Existing skills the answer refers to without listing them survive the replacement.
  const used = new Set([
    ...skeleton.heroTags.flatMap((item) => item.tags),
    ...skeleton.scenes.flatMap((scene) => scene.checks.map((check) => check.requiredTag)),
  ]);
  return [
    ...skeleton.skillTags.map((skill) => {
      const old = stored.get(skill.key);
      // A one-language answer keeps the stored label of the other language.
      return {
        ...skill,
        id: old?.id,
        labelRu: skill.labelRu || (old?.labelRu ?? ""),
        labelEn: skill.labelEn || (old?.labelEn ?? ""),
      };
    }),
    ...existing.skills.filter((skill) => !listed.has(skill.key) && used.has(skill.key)),
  ];
}

export function planDiceSave(
  mode: "append" | "replace",
  skeleton: GameSkeleton,
  level: DifficultyLevel,
  existing: ExistingDice = EMPTY,
): DicePlan {
  const replaced = mode === "replace" ? replacedDice(skeleton, level) : { skills: false, relations: false };
  const skills = replaced.skills || skeleton.skillTags.length > 0 ? planSkills(replaced.skills, skeleton, existing) : null;

  const heroTags = existing.slots.flatMap((slot) => {
    const sent = skeleton.heroTags.find((item) => item.role === slot.key)?.tags ?? [];
    if (replaced.skills) return [{ slotId: slot.id, tags: sent }];
    return sent.length > 0 ? [{ slotId: slot.id, tags: [...new Set([...slot.tags, ...sent])] }] : [];
  });

  const slotIds = new Map(existing.slots.map((slot) => [slot.key, slot.id]));
  const sent = skeleton.relations.flatMap(({ roleA, roleB, kind, noteRu, noteEn }) => {
    const slotAId = slotIds.get(roleA);
    const slotBId = slotIds.get(roleB);
    return slotAId && slotBId ? [normalisePair({ slotAId, slotBId, kind, noteRu, noteEn })] : [];
  });
  let relations: GameDiceInput["relations"] | null = null;
  if (replaced.relations) relations = sent;
  else if (mode === "append" && sent.length > 0) {
    const pair = (item: (typeof sent)[number]) => `${item.slotAId}|${item.slotBId}`;
    const taken = new Set(existing.relations.map((item) => pair(normalisePair(item))));
    relations = [...existing.relations, ...sent.filter((item) => !taken.has(pair(item)))];
  }

  return checkLimits({ skills, heroTags, relations });
}

/** Same limits as the editor. */
function checkLimits(plan: DicePlan): DicePlan {
  const { skills, heroTags, relations } = gameDiceInputSchema.shape;
  const result = z
    .object({ skills: skills.nullable(), heroTags, relations: relations.nullable() })
    .safeParse(plan);
  if (result.success) return result.data;
  throw new GenerationInvalidError(
    result.error.issues.map((issue) => {
      const path = issue.path.join(".");
      return problem("error", "save_limits", path, issue.message, { path });
    }),
  );
}
