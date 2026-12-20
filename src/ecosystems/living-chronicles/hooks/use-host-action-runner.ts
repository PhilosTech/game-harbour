"use client";

import { useCallback, useState } from "react";
import type { ActionAck } from "@/lib/realtime-client";
import type { HostAction } from "@/session-engine/room-host-action-schema";

export type RunHostActions = (...actions: HostAction[]) => Promise<boolean>;

/** Sends host actions in order and stops at the first rejected one; the server's reason is kept. */
export function useHostActionRunner(emit: (action: HostAction) => Promise<ActionAck>) {
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback<RunHostActions>(
    async (...actions) => {
      setIsBusy(true);
      setError(null);
      try {
        for (const action of actions) {
          const ack = await emit(action);
          if (!ack.ok) {
            setError(ack.error ?? "Action failed");
            return false;
          }
        }
        return true;
      } finally {
        setIsBusy(false);
      }
    },
    [emit],
  );

  return { run, isBusy, error, clearError: () => setError(null) };
}
