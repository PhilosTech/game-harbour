"use client";

import type { AnswerReport } from "@/ecosystems/living-chronicles/generation/draft/state";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { textareaClass } from "../editor/editor-styles";
import { buttonClass } from "./styles";

type AnswerStepProps = {
  answer: AnswerReport | null;
  onPaste: (raw: string) => void;
};

/** One field for every answer: skeleton, texts, a fix or the old format. */
export function AnswerStep({ answer, onPaste }: AnswerStepProps) {
  const t = useTranslations("generation");
  const [raw, setRaw] = useState("");

  return (
    <div className="space-y-2">
      <label className="block space-y-2">
        <span className="text-xs text-muted">{t("answer.label")}</span>
        <textarea
          value={raw}
          onChange={(event) => setRaw(event.target.value)}
          rows={8}
          placeholder={t("answer.placeholder")}
          className={`${textareaClass} font-mono`}
        />
      </label>
      <button
        type="button"
        onClick={() => {
          onPaste(raw);
          setRaw("");
        }}
        disabled={!raw.trim()}
        className={buttonClass}
      >
        {t("answer.check")}
      </button>
      <div role="status" className="space-y-1 text-xs text-amber-200">
        {answer?.repaired ? <p>{t("answer.repaired")}</p> : null}
        {answer?.truncated ? <p>{t("answer.truncated")}</p> : null}
      </div>
    </div>
  );
}
