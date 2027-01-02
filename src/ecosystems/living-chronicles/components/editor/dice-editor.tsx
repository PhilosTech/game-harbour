"use client";

import { SaveButton } from "@/ecosystems/living-chronicles/components/stages/save-button";
import { useDiceEditor } from "@/ecosystems/living-chronicles/hooks/use-dice-editor";
import type { ImportProblem } from "@/ecosystems/living-chronicles/generation/types";
import type { Languages } from "@/ecosystems/living-chronicles/lib/editor-rows";
import { useUnsavedEntry } from "@/ecosystems/living-chronicles/hooks/use-unsaved";
import type { EditorGame } from "@/ecosystems/living-chronicles/types/editor-game";
import { useTranslations } from "next-intl";
import { BlockCheck } from "../generation/block-check";
import { DiceToggles } from "./dice-toggles";
import { HeroSkillsEditor } from "./hero-skills-editor";
import { RelationsEditor } from "./relations-editor";
import { SaveFeedback } from "./save-feedback";
import { SkillsEditor } from "./skills-editor";

type DiceEditorProps = {
  game: EditorGame;
  languages: Languages;
  /** Found in the saved skills. */
  problems: ImportProblem[];
  onSaved: () => void;
};

/** Dice roles, skills and relations, saved and validated together. */
export function DiceEditor({ game, languages, problems, onSaved }: DiceEditorProps) {
  const t = useTranslations("diceEditor");
  const initialDice = game.dice;
  const heroes = game.heroSlots.flatMap((slot) => (slot.id && slot.key ? [{ ...slot, id: slot.id, key: slot.key }] : []));
  const editor = useDiceEditor(game.id, initialDice, heroes.map((hero) => hero.id));
  const { draft, update } = editor;
  const save = async () => {
    const ok = await editor.save();
    if (ok) onSaved();
    return ok;
  };
  useUnsavedEntry("dice", { isDirty: editor.isDirty, canSave: true, save });

  return (
    <section className="space-y-6">
      <DiceToggles config={draft.diceConfig} level={initialDice.level} onChange={(diceConfig) => update({ diceConfig })} />
      <SkillsEditor skills={draft.skills} languages={languages} onChange={(skills) => update({ skills })} />
      <HeroSkillsEditor
        heroes={heroes}
        skills={draft.skills}
        value={draft.heroSkills}
        onChange={(heroSkills) => update({ heroSkills })}
      />
      {initialDice.level === "EXTENDED" ? (
        <RelationsEditor
          relations={draft.relations}
          heroes={heroes}
          languages={languages}
          onChange={(relations) => update({ relations })}
        />
      ) : null}
      <SaveButton
        isSaving={editor.isSaving}
        onClick={() => void save()}
        className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border px-5 text-sm font-medium hover:border-accent disabled:opacity-60"
      >
        {t("save")}
      </SaveButton>
      <SaveFeedback error={editor.error} issues={editor.issues} warnings={editor.warnings} isSaved={editor.isSaved} />
      <BlockCheck problems={problems} />
    </section>
  );
}
