"use client";

import { useEffect, useRef } from "react";

/** Links and controls that take the host off the page; the latter are marked with this attribute. */
const LEAVING = "a[href], [data-leaves-page]";

/** Asks about unsaved changes before a link is followed or the tab is closed. Browser "Back" is not caught. */
export function useLeaveGuard(isDirty: boolean, guard: (action: () => void) => void) {
  const isPassing = useRef(false);

  useEffect(() => {
    if (!isDirty) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!isPassing.current) event.preventDefault();
    };
    const onClick = (event: MouseEvent) => {
      if (isPassing.current || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const target = event.target instanceof Element ? event.target.closest<HTMLElement>(LEAVING) : null;
      if (!target) return;
      const isStaying =
        target instanceof HTMLAnchorElement && (target.target === "_blank" || target.getAttribute("href")?.startsWith("#"));
      if (isStaying) return;
      event.preventDefault();
      event.stopPropagation();
      guard(() => {
        isPassing.current = true;
        target.click();
        // Client navigation leaves this page alive for a moment.
        window.setTimeout(() => (isPassing.current = false), 1000);
      });
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    window.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      window.removeEventListener("click", onClick, true);
    };
  }, [isDirty, guard]);
}
