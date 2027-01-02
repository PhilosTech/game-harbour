"use client";

import { ConfirmDialog, type ConfirmQuestion } from "@/components/shared/confirm-dialog";
import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";

type Confirm = (question: ConfirmQuestion) => Promise<boolean>;

const ConfirmContext = createContext<Confirm | null>(null);

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [question, setQuestion] = useState<ConfirmQuestion | null>(null);
  const resolveRef = useRef<((isConfirmed: boolean) => void) | null>(null);

  const answer = useCallback((isConfirmed: boolean) => {
    resolveRef.current?.(isConfirmed);
    resolveRef.current = null;
    setQuestion(null);
  }, []);

  const confirm = useCallback<Confirm>(
    (next) => {
      answer(false);
      return new Promise((resolve) => {
        resolveRef.current = resolve;
        setQuestion(next);
      });
    },
    [answer],
  );

  // The question belongs to the page that asked it.
  useEffect(() => () => answer(false), [pathname, answer]);

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {question ? <ConfirmDialog {...question} onAnswer={answer} /> : null}
    </ConfirmContext.Provider>
  );
}

/** Asks in the site's own dialog; resolves to false when the person cancels. */
export function useConfirm(): Confirm {
  const confirm = useContext(ConfirmContext);
  if (!confirm) throw new Error("useConfirm needs ConfirmProvider");
  return confirm;
}
