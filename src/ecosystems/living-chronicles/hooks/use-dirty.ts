"use client";

import { useState } from "react";

/** Compares the current value with the last saved one. */
export function useDirty(value: unknown) {
  const text = JSON.stringify(value);
  const [saved, setSaved] = useState(text);
  return { isDirty: text !== saved, markSaved: (next: unknown = value) => setSaved(JSON.stringify(next)) };
}
