"use client";

import { toGameData } from "@/ecosystems/living-chronicles/game-check/check-game";
import { useGameStages } from "@/ecosystems/living-chronicles/hooks/use-game-stages";
import { useGenerationFlow } from "@/ecosystems/living-chronicles/hooks/use-generation-flow";
import { UnsavedProvider } from "@/ecosystems/living-chronicles/hooks/use-unsaved";
import type { EditorGame } from "@/ecosystems/living-chronicles/types/editor-game";
import { useMemo } from "react";
import { StageList } from "./stage-list";

/** The game editor: one block open at a time, later stages locked until the earlier ones are saved. */
export function GameStages({ game }: { game: EditorGame }) {
  const stages = useGameStages(game);
  const data = useMemo(() => toGameData(game), [game]);
  const flow = useGenerationFlow(game.id, data, game.generationSettings);
  return (
    <UnsavedProvider runAfterSave={stages.runAfterSave} isRefreshing={stages.isRefreshing}>
      <StageList game={game} stages={stages} flow={flow} />
    </UnsavedProvider>
  );
}
