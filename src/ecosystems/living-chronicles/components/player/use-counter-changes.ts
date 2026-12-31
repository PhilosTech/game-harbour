"use client";

import type { VariableValues } from "@/ecosystems/living-chronicles/game-state";
import { useState } from "react";

/** How much each counter moved between two states. */
export function diffCounters(before: VariableValues, after: VariableValues): Record<string, number> {
  const changes: Record<string, number> = {};
  for (const [key, value] of Object.entries(after)) {
    const previous = before[key];
    if (typeof value === "number" && typeof previous === "number" && value !== previous) changes[key] = value - previous;
  }
  return changes;
}

const isSame = (a: VariableValues, b: VariableValues) =>
  Object.keys(b).length === Object.keys(a).length && Object.keys(b).every((key) => a[key] === b[key]);

/** The last change of the counters, kept until the next one. */
export function useCounterChanges(values: VariableValues): Record<string, number> {
  const [tracked, setTracked] = useState({ values, changes: {} as Record<string, number> });
  if (tracked.values === values || isSame(tracked.values, values)) return tracked.changes;
  const changes = diffCounters(tracked.values, values);
  setTracked({ values, changes });
  return changes;
}
