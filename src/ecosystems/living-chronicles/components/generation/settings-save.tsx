"use client";

import type { GenerationFlow } from "@/ecosystems/living-chronicles/hooks/use-generation-flow";
import { useTranslations } from "next-intl";
import { SaveFeedback } from "../editor/save-feedback";
import { BlockCheck } from "./block-check";
import { buttonClass } from "./styles";

export function SettingsSave({ flow }: { flow: GenerationFlow }) {
  const t = useTranslations("generation");
  const { save, isSaving, isSaved, error, issues } = flow.settingsSave;
  return (
    <div className="space-y-3">
      <button type="button" onClick={() => void save()} disabled={isSaving} className={buttonClass}>
        {isSaving ? "..." : t("saveSettings")}
      </button>
      <SaveFeedback error={error} issues={issues} warnings={[]} isSaved={isSaved} />
      <BlockCheck problems={flow.settingsProblems} />
    </div>
  );
}
