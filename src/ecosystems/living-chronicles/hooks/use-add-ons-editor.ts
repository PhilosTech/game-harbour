"use client";

import { checkAddOnContent, type AddOnStory } from "@/ecosystems/living-chronicles/add-ons/check";
import { addOnsToRequest, mergeAddOnContent } from "@/ecosystems/living-chronicles/add-ons/content";
import { parseAddOnAnswer } from "@/ecosystems/living-chronicles/add-ons/parse";
import type { AddOnContent, GameAddOnsDto } from "@/ecosystems/living-chronicles/add-ons/types";
import { buildAddOnsFixPrompt, buildAddOnsPrompt } from "@/ecosystems/living-chronicles/generation/prompt";
import type { GenerationGameData, GenerationParams, ImportProblem } from "@/ecosystems/living-chronicles/generation/types";
import { useLocale } from "next-intl";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { sendEditorRequest } from "./editor-request";

export function useAddOnsEditor(
  gameId: string,
  saved: GameAddOnsDto,
  story: AddOnStory,
  gameData: GenerationGameData,
  params: GenerationParams,
) {
  const locale = useLocale() === "en" ? "en" : "ru";
  const router = useRouter();
  /** null = nothing changed since the last save. */
  const [draft, setDraft] = useState<AddOnContent | null>(null);
  const [answerProblems, setAnswerProblems] = useState<ImportProblem[]>([]);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "failed">("idle");
  const content = draft ?? saved.content;
  const problems = useMemo(() => checkAddOnContent(content, story, saved.addOns), [content, story, saved.addOns]);
  const allProblems = [...answerProblems, ...problems];

  const change = (next: AddOnContent) => {
    setDraft(next);
    setStatus("idle");
  };

  const paste = (raw: string) => {
    const answer = parseAddOnAnswer(raw);
    if ("problems" in answer) {
      setAnswerProblems(answer.problems);
      return;
    }
    setAnswerProblems([]);
    change(mergeAddOnContent(content, answer.content, saved.addOns));
  };

  const save = async () => {
    setStatus("saving");
    const result = await sendEditorRequest(`/api/games/${gameId}/add-ons`, "PUT", { content });
    setStatus(result.ok ? "saved" : "failed");
    if (!result.ok) return;
    setDraft(null);
    router.refresh();
  };

  return {
    content,
    problems: allProblems,
    status,
    canSave: draft !== null && problems.length === 0 && status !== "saving",
    change,
    paste,
    save,
    prompt: () => buildAddOnsPrompt(gameData, params, story, addOnsToRequest(content, saved.addOns), locale),
    fixPrompt: () => buildAddOnsFixPrompt(allProblems, locale),
  };
}
