"use client";

import { useIllustrationCarousel } from "@/components/player/use-illustration-carousel";
import type { VisibleSceneIllustration } from "@/types/scene-play-state";
import { useTranslations } from "next-intl";

type SceneIllustrationCarouselProps = {
  illustrations: VisibleSceneIllustration[];
};

const NAV_BUTTON_CLASS =
  "absolute top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-black/50 text-xl text-white backdrop-blur-sm hover:bg-black/65 focus-visible:outline-2 focus-visible:outline-accent";

export function SceneIllustrationCarousel({
  illustrations,
}: SceneIllustrationCarouselProps) {
  const t = useTranslations("playerStage");
  const total = illustrations.length;
  const carousel = useIllustrationCarousel(total);
  const hasSeveral = total > 1;

  return (
    <section
      aria-roledescription={t("carousel")}
      aria-label={t("illustrations")}
      className="relative w-full max-w-sm shrink-0 self-center"
    >
      <ul
        ref={carousel.trackRef}
        onScroll={carousel.onScroll}
        className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-2xl border border-white/20 bg-black/40 shadow-xl backdrop-blur-sm [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {illustrations.map((illustration, index) => (
          <li
            key={illustration.id}
            role="group"
            aria-roledescription={t("slide")}
            aria-label={t("slideLabel", { current: index + 1, total })}
            aria-hidden={hasSeveral && index !== carousel.activeIndex}
            className="flex w-full shrink-0 snap-center items-center justify-center"
          >
            <img
              src={illustration.imageUrl}
              alt=""
              draggable={false}
              className="max-h-[min(26vh,260px)] w-full object-contain"
            />
          </li>
        ))}
      </ul>

      {hasSeveral ? (
        <>
          <button
            type="button"
            onClick={carousel.goPrevious}
            aria-label={t("previousIllustration")}
            className={`${NAV_BUTTON_CLASS} left-1.5`}
          >
            <span aria-hidden>‹</span>
          </button>
          <button
            type="button"
            onClick={carousel.goNext}
            aria-label={t("nextIllustration")}
            className={`${NAV_BUTTON_CLASS} right-1.5`}
          >
            <span aria-hidden>›</span>
          </button>
          <p
            aria-live="polite"
            className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 rounded-lg bg-black/55 px-2.5 py-0.5 text-xs tabular-nums text-white backdrop-blur-sm"
          >
            {t("slideLabel", { current: carousel.activeIndex + 1, total })}
          </p>
        </>
      ) : null}
    </section>
  );
}
