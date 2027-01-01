"use client";

import { GameSetupEditor } from "@/components/bridge/game-setup-editor";
import { gameLanguages } from "@/ecosystems/living-chronicles/add-ons/story";
import { promptBlockers, toAddOnStory, toGameData } from "@/ecosystems/living-chronicles/game-check/check-game";
import type { SectionId } from "@/ecosystems/living-chronicles/game-check/sections";
import type { GameStages } from "@/ecosystems/living-chronicles/hooks/use-game-stages";
import type { GenerationFlow } from "@/ecosystems/living-chronicles/hooks/use-generation-flow";
import type { EditorGame } from "@/ecosystems/living-chronicles/types/editor-game";
import { useTranslations } from "next-intl";
import { AddOnsPanel } from "../add-ons/add-ons-panel";
import { DiceEditor } from "../editor/dice-editor";
import { GameStateEditor } from "../editor/game-state-editor";
import { GenerationPanel } from "../generation/generation-panel";
import { DetailsSection } from "./details-section";
import { ScenesSection } from "./scenes-section";
import { SettingsSection } from "./settings-section";

type StageBodyProps = {
  id: SectionId;
  game: EditorGame;
  stages: GameStages;
  flow: GenerationFlow;
  onOpen: (id: SectionId) => void;
};

export function StageBody({ id, game, stages, flow, onOpen }: StageBodyProps) {
  const t = useTranslations("stages");
  const problems = stages.problems.filter((item) => item.section === id);
  const onSaved = (isMovingOn: boolean) => stages.onSaved(id, isMovingOn);
  const onReviewSaved = () => stages.onSaved(id, false);
  const saveLabel = t(stages.isBuilt ? "save" : "saveAndContinue");
  const languageList = gameLanguages(game);
  const languages = { ru: languageList.includes("ru"), en: languageList.includes("en") };

  switch (id) {
    case "details":
      return <DetailsSection game={game} saveLabel={saveLabel} onSaved={onSaved} />;
    case "heroes":
      return <GameSetupEditor game={game} problems={problems} saveLabel={saveLabel} onSaved={onSaved} />;
    case "settings":
      return (
        <SettingsSection
          gameId={game.id}
          addOns={game.addOns.addOns}
          flow={flow}
          saveLabel={saveLabel}
          onSaved={onSaved}
        />
      );
    case "generate":
      return (
        <GenerationPanel
          game={game}
          flow={flow}
          blockers={[...new Set(promptBlockers(stages.problems).map((item) => item.section))]}
          onOpen={onOpen}
          onSkip={stages.isBuilt ? undefined : stages.skipAi}
        />
      );
    case "scenes":
      return <ScenesSection game={game} problems={problems} onSaved={onReviewSaved} />;
    case "state":
      return <GameStateEditor game={game} problems={problems} languages={languages} onSaved={onReviewSaved} />;
    case "dice":
      return <DiceEditor game={game} problems={problems} languages={languages} onSaved={onReviewSaved} />;
    case "addOns":
      return (
        <AddOnsPanel
          gameId={game.id}
          saved={game.addOns}
          story={toAddOnStory(game)}
          gameData={toGameData(game)}
          params={game.generationSettings}
          onSaved={onReviewSaved}
        />
      );
  }
}
