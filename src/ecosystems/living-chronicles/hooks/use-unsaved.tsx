"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { UnsavedDialog } from "../components/stages/unsaved-dialog";

export type UnsavedEntry = {
  isDirty: boolean;
  /** False while the block has an error that the server would refuse. */
  canSave: boolean;
  /** Saves without moving to the next stage; false = it was refused. */
  save: () => Promise<boolean>;
  /** For drafts that outlive the closed block. */
  discard?: () => void;
};

type UnsavedRegistry = {
  register: (key: string, entry: UnsavedEntry) => void;
  unregister: (key: string) => void;
  dirtyKeys: string[];
  /** Runs the action at once, or asks first when a block under `prefix` has unsaved changes. */
  guard: (action: () => void, prefix?: string) => void;
  /** The page is fetching the game after a save. */
  isRefreshing: boolean;
};

const UnsavedContext = createContext<UnsavedRegistry | null>(null);

export function useUnsaved(): UnsavedRegistry {
  const registry = useContext(UnsavedContext);
  if (!registry) throw new Error("useUnsaved needs UnsavedProvider");
  return registry;
}

/** Keys start with the section id, e.g. "scenes:<scene id>". */
export function useUnsavedEntry(key: string, entry: UnsavedEntry) {
  const { register, unregister } = useUnsaved();
  useEffect(() => register(key, entry));
  useEffect(() => () => unregister(key), [key, unregister]);
}

type UnsavedProviderProps = {
  /** Runs an action once the page shows the saved data. */
  runAfterSave: (action: () => void) => void;
  isRefreshing: boolean;
  children: ReactNode;
};

export function UnsavedProvider({ runAfterSave, isRefreshing, children }: UnsavedProviderProps) {
  const entries = useRef(new Map<string, UnsavedEntry>());
  const [dirtyKeys, setDirtyKeys] = useState<string[]>([]);
  const [pending, setPending] = useState<{ action: () => void; keys: string[] } | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const sync = useCallback(() => {
    const next = [...entries.current].filter(([, entry]) => entry.isDirty).map(([key]) => key);
    setDirtyKeys((current) => (current.join("|") === next.join("|") ? current : next));
  }, []);
  const register = useCallback(
    (key: string, entry: UnsavedEntry) => {
      entries.current.set(key, entry);
      sync();
    },
    [sync],
  );
  const unregister = useCallback(
    (key: string) => {
      entries.current.delete(key);
      sync();
    },
    [sync],
  );
  const guard = useCallback((action: () => void, prefix = "") => {
    const keys = [...entries.current].filter(([key, entry]) => entry.isDirty && key.startsWith(prefix)).map(([key]) => key);
    if (keys.length === 0) action();
    else setPending({ action, keys });
  }, []);

  const pendingEntries = (pending?.keys ?? []).flatMap((key) => entries.current.get(key) ?? []);
  const saveAndGo = async () => {
    if (!pending) return;
    setIsSaving(true);
    let isSaved = true;
    for (const entry of pendingEntries) isSaved = isSaved && (await entry.save());
    setIsSaving(false);
    setPending(null);
    // A refused save keeps the block open: its errors are shown under its button.
    if (isSaved) runAfterSave(pending.action);
  };
  const discardAndGo = () => {
    if (!pending) return;
    pendingEntries.forEach((entry) => entry.discard?.());
    setPending(null);
    pending.action();
  };

  const registry = useMemo(
    () => ({ register, unregister, dirtyKeys, guard, isRefreshing }),
    [register, unregister, dirtyKeys, guard, isRefreshing],
  );
  return (
    <UnsavedContext.Provider value={registry}>
      {children}
      {pending ? (
        <UnsavedDialog
          canSave={pendingEntries.every((entry) => entry.canSave)}
          isSaving={isSaving}
          onSave={() => void saveAndGo()}
          onDiscard={discardAndGo}
          onStay={() => setPending(null)}
        />
      ) : null}
    </UnsavedContext.Provider>
  );
}
