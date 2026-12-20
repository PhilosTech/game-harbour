"use client";

import { useCallback, useRef, useState } from "react";

export function useIllustrationCarousel(slideCount: number) {
  const trackRef = useRef<HTMLUListElement>(null);
  const [rawIndex, setRawIndex] = useState(0);
  const activeIndex = Math.min(rawIndex, Math.max(slideCount - 1, 0));

  // Native scroll-snap handles touch swipe; this only mirrors the snapped slide into state.
  const onScroll = useCallback(() => {
    const track = trackRef.current;
    if (!track || track.clientWidth === 0) {
      return;
    }
    setRawIndex(Math.round(track.scrollLeft / track.clientWidth));
  }, []);

  const goTo = useCallback(
    (index: number) => {
      const track = trackRef.current;
      if (!track || slideCount === 0) {
        return;
      }
      // Wraps around so the nav buttons never become disabled and drop keyboard focus.
      const target = (index + slideCount) % slideCount;
      track.scrollTo({ left: target * track.clientWidth, behavior: "smooth" });
      setRawIndex(target);
    },
    [slideCount],
  );

  return {
    trackRef,
    activeIndex,
    onScroll,
    goPrevious: () => goTo(activeIndex - 1),
    goNext: () => goTo(activeIndex + 1),
  };
}
