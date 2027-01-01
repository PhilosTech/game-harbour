"use client";

import { stageNumber, type SectionId } from "@/ecosystems/living-chronicles/game-check/sections";
import { useTranslations } from "next-intl";
import { buttonClass } from "../generation/styles";

type SectionLinksProps = {
  text: string;
  sections: SectionId[];
  onOpen: (id: SectionId) => void;
};

/** Blocks the host has to fix, each opened with a click. */
export function SectionLinks({ text, sections, onOpen }: SectionLinksProps) {
  const t = useTranslations("stages");
  if (sections.length === 0) return null;
  return (
    <div role="alert" className="space-y-3 rounded-xl border border-red-900/60 p-3 text-sm text-red-300">
      <p>{text}</p>
      <div className="flex flex-wrap gap-2">
        {sections.map((id) => (
          <button key={id} type="button" onClick={() => onOpen(id)} className={`${buttonClass} text-foreground`}>
            {t("goTo", { number: stageNumber(id), title: t(`titles.${id}`) })}
          </button>
        ))}
      </div>
    </div>
  );
}
