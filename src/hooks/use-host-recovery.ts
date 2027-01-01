import { useEffect, useState } from "react";
import { sendJson } from "@/lib/send-json";
import type { HostRecovery } from "@/server/host-recovery";

/** What the host would tell the administrator to get back in. Loaded only while the window is open. */
export function useHostRecovery() {
  const [recovery, setRecovery] = useState<HostRecovery | null>(null);
  const [hasLoadError, setHasLoadError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      try {
        const response = await fetch("/api/account/recovery", {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error(`Status ${response.status}`);
        const { data } = (await response.json()) as { data: HostRecovery };
        setRecovery(data);
      } catch {
        if (!controller.signal.aborted) setHasLoadError(true);
      }
    };
    void load();
    return () => controller.abort();
  }, []);

  const saveWord = async (recoveryWord: string): Promise<boolean> => {
    const { code } = await sendJson("/api/account/recovery", "PUT", {
      recoveryWord,
    });
    if (code !== null) return false;
    setRecovery((current) => current && { ...current, recoveryWord });
    return true;
  };

  return { recovery, hasLoadError, saveWord };
}
