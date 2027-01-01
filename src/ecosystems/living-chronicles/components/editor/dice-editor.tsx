"use client";

import { useDiceEditor } from "@/ecosystems/living-chronicles/hooks/use-dice-editor";
import type { ImportProblem } from "@/ecosystems/living-chronicles/generation/types";
import type { Languages } from "@/ecosystems/living-chronicles/lib/editor-rows";
import type { EditorRef, GameDiceDto } from "@/ecosystems/living-chronicles/types/game-state-dto";
import { useTranslations } from "next-intl";
import { BlockCheck } from "../generation/block-check";
import { DiceToggles } from "./dice-toggles";
import { HeroSkillsEditor } from "./hero-skills-editor";
import { RelationsEditor } from "./relations-editor";
import { SaveFeedback } from "./save-feedback";
import { SkillsEditor } from "./skills-editor";

type DiceEditorProps = {
  gameId: string;
  initialDice: GameDiceDto;
  /** Saved hero slots only. */
  heroes: EditorRef[];
  languages: Languages;
  /** Found in the saved skills. */
  problems: ImportProblem[];
};

/** Dice roles, skills and relations, saved and validated together. */
export function DiceEditor({ gameId, initialDice, heroes, languages, problems }: DiceEditorProps) {
  const t = useTranslations("diceEditor");
  const editor = useDiceEditor(gameId, initialDice, heroes.map((hero) => hero.id));
  const { draft, update } = editor;

  return (
    <section className="space-y-6 rounded-2xl border border-border bg-card p-5">
      <h2 className="text-lg font-semibold">{t("title")}</h2>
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
      <button
        type="button"
        onClick={editor.save}
        disabled={editor.isSaving}
        className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border px-5 text-sm font-medium hover:border-accent disabled:opacity-60"
      >
        {editor.isSaving ? "..." : t("save")}
      </button>
      <SaveFeedback error={editor.error} issues={editor.issues} warnings={editor.warnings} isSaved={editor.isSaved} />
      <BlockCheck problems={problems} />
    </section>
  );
}
