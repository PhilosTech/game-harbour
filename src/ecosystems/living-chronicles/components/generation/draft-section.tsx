"use client";

import { replacedDice } from "@/ecosystems/living-chronicles/generation/draft/replaced-dice";
import type { GenerationFlow } from "@/ecosystems/living-chronicles/hooks/use-generation-flow";
import type { useGenerationSave } from "@/ecosystems/living-chronicles/hooks/use-generation-save";
import { LegacyDraft } from "./legacy-draft";
import { ReviewDice } from "./review-dice";
import { ReviewScene } from "./review-scene";
import { ReviewState } from "./review-state";
import { SaveStep } from "./save-step";

type DraftSectionProps = {
  gameId: string;
  flow: GenerationFlow;
  saving: ReturnType<typeof useGenerationSave>;
  hasExisting: boolean;
  existingImageCount: number;
};

/** Review and save of whatever is in the draft: the old format or the v2 game. */
export function DraftSection({ gameId, flow, saving, hasExisting, existingImageCount }: DraftSectionProps) {
  const { draft, settings, state } = flow;
  const { legacy, skeleton, texts } = draft;
  const common = { hasExisting, existingImageCount, isSaving: saving.isSaving, error: saving.error };

  if (legacy) {
    return (
      <div className="space-y-4 border-t border-border pt-4">
        <LegacyDraft scenes={legacy.scenes} onChange={(scenes) => flow.update({ legacy: { ...legacy, scenes } })} />
        <SaveStep
          {...common}
          canSave={legacy.scenes.length > 0}
          onSave={(mode) => saving.save(`/api/games/${gameId}/scenes/import`, { mode, ...legacy })}
        />
      </div>
    );
  }
  if (!skeleton) return null;

  return (
    <div className="space-y-4 border-t border-border pt-4">
      <ReviewState skeleton={skeleton} texts={texts} />
      <ReviewDice skeleton={skeleton} />
      <ul className="space-y-3">
        {skeleton.scenes.map((scene) => (
          <ReviewScene
            key={scene.sceneKey}
            scene={scene}
            written={texts.scenes.find((item) => item.sceneKey === scene.sceneKey)}
          />
        ))}
      </ul>
      <SaveStep
        {...common}
        replaced={replacedDice(skeleton, settings.level)}
        canSave={state.canSave}
        onSave={(mode) =>
          saving.save(`/api/games/${gameId}/scenes/generation`, { mode, params: settings, skeleton, texts })
        }
      />
    </div>
  );
}
