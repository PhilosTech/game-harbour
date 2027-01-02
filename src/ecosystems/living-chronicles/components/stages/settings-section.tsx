"use client";

import { SaveButton } from "@/ecosystems/living-chronicles/components/stages/save-button";
import type { AddOn } from "@/ecosystems/living-chronicles/add-ons/types";
import type { GenerationFlow } from "@/ecosystems/living-chronicles/hooks/use-generation-flow";
import { useUnsavedEntry } from "@/ecosystems/living-chronicles/hooks/use-unsaved";
import { AddOnToggles } from "../add-ons/add-on-toggles";
import { SaveFeedback } from "../editor/save-feedback";
import { BlockCheck } from "../generation/block-check";
import { SettingsStep } from "../generation/settings-step";
import { buttonClass } from "../generation/styles";

type SettingsSectionProps = {
  gameId: string;
  addOns: AddOn[];
  flow: GenerationFlow;
  saveLabel: string;
  onSaved: (isMovingOn: boolean) => void;
};

export function SettingsSection({ gameId, addOns, flow, saveLabel, onSaved }: SettingsSectionProps) {
  const { isSaving, isSaved, error, issues } = flow.settingsSave;
  const save = async (isMovingOn: boolean) => {
    const ok = await flow.settingsSave.save();
    if (ok) onSaved(isMovingOn);
    return ok;
  };
  useUnsavedEntry("settings", {
    isDirty: flow.isSettingsDirty,
    canSave: true,
    save: () => save(false),
    discard: () => flow.update({ settings: null }),
  });

  return (
    <div className="space-y-4">
      <SettingsStep settings={flow.settings} onChange={flow.changeSettings}>
        <AddOnToggles gameId={gameId} saved={addOns} />
      </SettingsStep>
      <SaveButton
        isSaving={isSaving}
        onClick={() => void save(true)}
        className={buttonClass}
      >
        {saveLabel}
      </SaveButton>
      <SaveFeedback error={error} issues={issues} warnings={[]} isSaved={isSaved} />
      <BlockCheck problems={flow.settingsProblems} />
    </div>
  );
}
