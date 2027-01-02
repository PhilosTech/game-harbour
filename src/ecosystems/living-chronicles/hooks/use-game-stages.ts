"use client";

import { checkGame, type GameProblem } from "@/ecosystems/living-chronicles/game-check/check-game";
import { isGameBuilt, nextSection, sectionStates } from "@/ecosystems/living-chronicles/game-check/section-states";
import { isSectionId, SECTIONS, type SectionId } from "@/ecosystems/living-chronicles/game-check/sections";
import type { EditorGame } from "@/ecosystems/living-chronicles/types/editor-game";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";

const problemId = ({ section, code, path }: GameProblem) => `${section}|${code}|${path}`;

export const sectionElementId = (id: SectionId) => `stage-${id}`;

type Saved = { section: SectionId; isMovingOn: boolean; before: Set<string> };

export function useGameStages(game: EditorGame) {
  const router = useRouter();
  const [isRefreshing, startRefresh] = useTransition();
  const [isAiSkipped, setIsAiSkipped] = useState(false);
  const problems = useMemo(() => checkGame(game), [game]);
  const states = useMemo(() => sectionStates(game, problems, isAiSkipped), [game, problems, isAiSkipped]);
  const [openId, setOpenId] = useState<SectionId | null>(() => nextSection(states));
  /** Blocks that the last save broke. */
  const [broken, setBroken] = useState<SectionId[]>([]);
  const saved = useRef<Saved | null>(null);
  const waiting = useRef<(() => void)[]>([]);

  const open = useCallback((id: SectionId | null) => {
    setBroken([]);
    setOpenId(id);
    if (!id) return;
    // After the render that opens it, or the page would scroll to its old place.
    window.requestAnimationFrame(() =>
      window.requestAnimationFrame(() => document.getElementById(sectionElementId(id))?.scrollIntoView()),
    );
  }, []);

  // Generation reloads the page and names the block to open.
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (!isSectionId(id)) return;
    window.history.replaceState(null, "", window.location.pathname);
    open(id);
  }, [open]);

  const onSaved = (section: SectionId, isMovingOn: boolean) => {
    const errors = problems.filter((item) => item.severity === "error");
    saved.current = { section, isMovingOn, before: new Set(errors.map(problemId)) };
    startRefresh(() => router.refresh());
  };

  // Runs when the refreshed game has arrived: only then it is known what the save broke.
  useEffect(() => {
    if (isRefreshing || !saved.current) return;
    const { section, isMovingOn, before } = saved.current;
    saved.current = null;
    const nowBroken = new Set(
      problems
        .filter((item) => item.severity === "error" && item.section !== section && !before.has(problemId(item)))
        .map((item) => item.section),
    );
    const next = SECTIONS[SECTIONS.indexOf(section) + 1];
    const canMoveOn = isMovingOn && !isGameBuilt(game) && nowBroken.size === 0 && next && states[next] !== "locked";
    if (canMoveOn) open(next);
    waiting.current.splice(0).forEach((action) => action());
    setBroken(SECTIONS.filter((id) => nowBroken.has(id)));
  }, [isRefreshing, problems, states, game, open]);

  const runAfterSave = useCallback((action: () => void) => {
    if (saved.current) waiting.current.push(action);
    else action();
  }, []);

  const skipAi = () => {
    setIsAiSkipped(true);
    open("scenes");
  };

  return { problems, states, openId, open, broken, onSaved, runAfterSave, isRefreshing, skipAi, isBuilt: isGameBuilt(game) };
}

export type GameStages = ReturnType<typeof useGameStages>;
