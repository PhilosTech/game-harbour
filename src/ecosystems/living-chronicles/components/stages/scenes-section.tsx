"use client";

import type { GameProblem } from "@/ecosystems/living-chronicles/game-check/check-game";
import type { EditorGame } from "@/ecosystems/living-chronicles/types/editor-game";
import type { SceneEditorContext } from "@/ecosystems/living-chronicles/types/game-state-dto";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { SceneCard } from "../editor/scene-card";
import { ProblemList } from "../generation/problem-list";
import { AddSceneForm } from "./add-scene-form";

type ScenesSectionProps = {
  game: EditorGame;
  problems: GameProblem[];
  onSaved: () => void;
};

export function ScenesSection({ game, problems, onSaved }: ScenesSectionProps) {
  const t = useTranslations("bridge");
  const { scenes, heroSlots, traits, gameState, dice, generationSettings } = game;
  // Only saved hero slots and traits can be linked to tasks and checks.
  const context = useMemo<SceneEditorContext>(
    () => ({
      variables: gameState.variables,
      heroSlots: heroSlots.flatMap((slot) => (slot.id && slot.key ? [{ ...slot, id: slot.id, key: slot.key }] : [])),
      skills: dice.skills,
      traits: traits.flatMap((trait) => (trait.id && trait.key ? [{ ...trait, id: trait.id, key: trait.key }] : [])),
      level: generationSettings.level,
    }),
    [gameState.variables, heroSlots, traits, dice.skills, generationSettings.level],
  );

  return (
    <div className="space-y-4">
      <ProblemList problems={problems} sceneKeys={[]} />
      {scenes.length > 0 ? (
        <ul className="space-y-4">
          {scenes.map((scene) => (
            <SceneCard
              key={scene.id}
              gameId={game.id}
              scene={scene}
              context={context}
              onUpdated={onSaved}
              onDeleted={onSaved}
            />
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted">{t("noScenesYet")}</p>
      )}
      <AddSceneForm key={scenes.length} game={game} onSaved={onSaved} />
    </div>
  );
}
