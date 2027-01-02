"use client";

import type { CheckVerdict } from "@/ecosystems/living-chronicles/game-state";
import { useCallback, useEffect, useState } from "react";

const PLAQUE_MS = 6000;
/** How long a verdict stays when the next roll is already waiting. */
const SHORT_PLAQUE_MS = 2000;

export type CheckVerdictPhase = "idle" | "rolling" | "plaque";

type Tracked = {
  /** Verdict seen on mount is not replayed after a reconnect or reload. */
  verdict: CheckVerdict | null;
  phase: CheckVerdictPhase;
};

/** Drives check verdicts one by one through the 3D dice and then a short plaque. */
export function useCheckVerdict(incoming: CheckVerdict | null) {
  const [tracked, setTracked] = useState<Tracked>(() => ({ verdict: incoming, phase: "idle" }));
  const [hasStartedDice, setHasStartedDice] = useState(false);
  const hasNext = incoming !== null && incoming.requestId !== tracked.verdict?.requestId;

  if (incoming === null) {
    // A new roll has been asked for: the previous result leaves the screen.
    if (tracked.phase !== "idle") setTracked({ ...tracked, phase: "idle" });
  } else if (hasNext && tracked.phase === "idle") {
    setTracked({ verdict: incoming, phase: "rolling" });
    if (!hasStartedDice) setHasStartedDice(true);
  }

  const { verdict, phase } = tracked;

  const finishRoll = useCallback((requestId: string) => {
    setTracked((current) =>
      current.verdict?.requestId === requestId && current.phase === "rolling"
        ? { ...current, phase: "plaque" }
        : current,
    );
  }, []);

  useEffect(() => {
    if (phase !== "plaque") return undefined;
    const timer = window.setTimeout(
      () => setTracked((current) => ({ ...current, phase: "idle" })),
      hasNext ? SHORT_PLAQUE_MS : PLAQUE_MS,
    );
    return () => window.clearTimeout(timer);
  }, [phase, verdict?.requestId, hasNext]);

  const close = useCallback(() => setTracked((current) => ({ ...current, phase: "idle" })), []);

  /** Rolls whose dice have not settled yet: showing their result would spoil the throw. */
  const unseenIds = [
    ...(phase === "rolling" && verdict ? [verdict.requestId] : []),
    ...(hasNext ? [incoming.requestId] : []),
  ];

  return {
    close,
    unseenIds,
    /** The one on screen; a newer verdict waits for it to finish. */
    verdict,
    phase,
    /** The dice canvas mounts on the first check roll and then stays mounted. */
    hasStartedDice,
    finishRoll,
  };
}
