import { SceneType } from "@prisma/client";
import type { CheckRoll } from "@/ecosystems/living-chronicles/game-state";
import type { AppliedOutcome, RoomState } from "@/session-engine/room-events";
import { isSceneOpen } from "@/session-engine/room-add-ons";
import {
  findSceneGameData,
  type RoomOutcomeDefinition,
  type RoomSceneGameData,
} from "@/session-engine/room-game";
import type { SessionSceneData } from "@/types/session-scene";

export type OutcomeGroup = {
  group: string;
  outcomes: RoomOutcomeDefinition[];
  applied: AppliedOutcome | null;
};

export type SceneCheckRoll = { eventId: string; check: CheckRoll };

export type ConsoleScene = {
  scene: SessionSceneData;
  game: RoomSceneGameData | null;
  outcomeGroups: OutcomeGroup[];
  /** Rolls made in this scene, oldest first. */
  rolls: SceneCheckRoll[];
  nextScene: SessionSceneData | null;
  /** No playable scene after this one: the finale is resolved here. */
  isFinalScene: boolean;
};

function groupOutcomes(
  outcomes: RoomOutcomeDefinition[],
  applied: AppliedOutcome[],
  sceneKey: string,
): OutcomeGroup[] {
  const groups = new Map<string, RoomOutcomeDefinition[]>();
  for (const outcome of [...outcomes].sort((a, b) => a.order - b.order)) {
    groups.set(outcome.group, [...(groups.get(outcome.group) ?? []), outcome]);
  }
  return [...groups.entries()].map(([group, items]) => ({
    group,
    outcomes: items,
    applied: applied.find((item) => item.sceneKey === sceneKey && item.group === group) ?? null,
  }));
}

export function buildConsoleScene(room: RoomState, scenes: SessionSceneData[]): ConsoleScene | null {
  const active = room.activeScene;
  if (!active) return null;
  const scene = scenes.find((item) => item.sceneKey === active.sceneKey);
  if (!scene) return null;

  const game = findSceneGameData(room.game, scene.sceneKey);
  const nextScene =
    scenes.find(
      (item) => item.order > scene.order && item.type !== SceneType.NOTE && isSceneOpen(room, item.sceneKey),
    ) ?? null;
  const rolls = room.journal.flatMap((entry) =>
    entry.kind === "check_rolled" && entry.check.sceneKey === scene.sceneKey
      ? [{ eventId: entry.eventId, check: entry.check }]
      : [],
  );

  return {
    scene,
    game,
    outcomeGroups: groupOutcomes(game?.outcomes ?? [], room.appliedOutcomes, scene.sceneKey),
    rolls,
    nextScene,
    isFinalScene: nextScene === null,
  };
}

/** Latest roll of the outcome's group in this scene, linked into outcome_applied. */
export function findGroupRollEventId(model: ConsoleScene, group: string): string | undefined {
  return [...model.rolls].reverse().find((roll) => roll.check.group === group)?.eventId;
}
