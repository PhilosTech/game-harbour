"use client";

import type { CheckVerdict } from "@/ecosystems/living-chronicles/game-state";
import { useCallback, useEffect, useState } from "react";

const PLAQUE_MS = 6000;

export type CheckVerdictPhase = "idle" | "rolling" | "plaque";

type Tracked = {
  /** Verdict seen on mount is not replayed after a reconnect or reload. */
  requestId: string | null;
  phase: CheckVerdictPhase;
};

/** Drives one check verdict through the 3D dice and then a short plaque. */
export function useCheckVerdict(verdict: CheckVerdict | null) {
  const incomingId = verdict?.requestId ?? null;
  const [tracked, setTracked] = useState<Tracked>(() => ({
    requestId: incomingId,
    phase: "idle",
  }));
  const [hasStartedDice, setHasStartedDice] = useState(false);

  if (incomingId !== null && incomingId !== tracked.requestId) {
    setTracked({ requestId: incomingId, phase: "rolling" });
    if (!hasStartedDice) setHasStartedDice(true);
  }

  const phase = incomingId === tracked.requestId ? tracked.phase : "idle";

  const finishRoll = useCallback((requestId: string) => {
    setTracked((current) =>
      current.requestId === requestId && current.phase === "rolling"
        ? { ...current, phase: "plaque" }
        : current,
    );
  }, []);

  useEffect(() => {
    if (phase !== "plaque") return undefined;
    const timer = window.setTimeout(() => {
      setTracked((current) => ({ ...current, phase: "idle" }));
    }, PLAQUE_MS);
    return () => window.clearTimeout(timer);
  }, [phase, tracked.requestId]);

  return {
    phase,
    /** The dice canvas mounts on the first check roll and then stays mounted. */
    hasStartedDice,
    finishRoll,
  };
}
