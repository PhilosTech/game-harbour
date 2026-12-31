"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useTranslations } from "next-intl";

const MIN_ROLL_MS = 3800;
/** Lets the first throw be read before the second one starts. */
const FOLLOW_UP_PAUSE_MS = 600;

type DiceBoxInstance = {
  initialize: () => Promise<void>;
  roll: (notation: string) => Promise<unknown>;
  /** Throws more dice and keeps the ones already on the table. */
  add: (notation: string) => Promise<unknown>;
};

type DiceRollSceneProps = {
  rollId: string | null;
  notation: string | null;
  /** Thrown after `notation` has settled. */
  followUpNotation?: string | null;
  onComplete: (rollId: string) => void;
  onError?: (rollId: string) => void;
};

function wait(ms: number) {
  return new Promise<void>((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

async function waitForLayout(container: HTMLElement) {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    if (container.clientWidth >= 200 && container.clientHeight >= 200) {
      return;
    }
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => resolve());
    });
  }
}

export function DiceRollScene({
  rollId,
  notation,
  followUpNotation = null,
  onComplete,
  onError,
}: DiceRollSceneProps) {
  const t = useTranslations("dice");
  const containerRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<DiceBoxInstance | null>(null);
  const readyRef = useRef<Promise<void> | null>(null);
  const rolledIdsRef = useRef<Set<string>>(new Set());
  const latestStartedIdRef = useRef<string | null>(null);
  const onCompleteRef = useRef(onComplete);
  const onErrorRef = useRef(onError);
  const reactId = useId();
  const containerId = `dice-roll-scene-${reactId.replace(/:/g, "")}`;
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    onCompleteRef.current = onComplete;
    onErrorRef.current = onError;
  }, [onComplete, onError]);

  // Create and initialize the dice box exactly once for the component's
  // lifetime. The container stays mounted (hidden when idle) for the whole
  // session so this expensive setup (new WebGL context, physics world,
  // theme assets) never repeats between rolls.
  useEffect(() => {
    let cancelled = false;
    const container = containerRef.current;

    if (!container) {
      return undefined;
    }

    container.id = containerId;

    readyRef.current = (async () => {
      try {
        await waitForLayout(container);

        const DiceBox = (await import("@3d-dice/dice-box-threejs")).default;

        if (cancelled) {
          return;
        }

        const box = new DiceBox(`#${containerId}`, {
          assetPath: "/assets/dice-threejs/",
          sounds: false,
          shadows: false,
          theme_surface: "green-felt",
          theme_colorset: "white",
          theme_material: "plastic",
          theme_texture: "",
          strength: 1,
          gravity_multiplier: 400,
          light_intensity: 0.85,
          iterationLimit: 1000,
        }) as DiceBoxInstance;

        await box.initialize();

        if (cancelled) {
          return;
        }

        boxRef.current = box;
        window.dispatchEvent(new Event("resize"));
      } catch (error) {
        console.error("Dice roll scene failed to initialize", error);
        if (!cancelled) {
          setHasFailed(true);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [containerId]);

  // Before the roll starts, a cleanup (Strict Mode, Fast Refresh, remount)
  // releases it so the re-run plays it; once started it always completes.
  useEffect(() => {
    if (!rollId || !notation || rolledIdsRef.current.has(rollId)) {
      return;
    }

    let cancelled = false;
    let hasStarted = false;
    const currentRollId = rollId;
    const currentNotation = notation;
    const currentFollowUp = followUpNotation;
    const rolledIds = rolledIdsRef.current;
    rolledIds.add(currentRollId);

    async function performRoll() {
      try {
        await readyRef.current;
        if (cancelled) {
          return;
        }

        hasStarted = true;
        latestStartedIdRef.current = currentRollId;
        const box = boxRef.current;
        if (box) {
          const rollStartedAt = Date.now();
          await box.roll(currentNotation);

          if (currentFollowUp) {
            await wait(FOLLOW_UP_PAUSE_MS);
            // A newer roll has taken over the table: do not add our dice to it.
            if (latestStartedIdRef.current !== currentRollId) return;
            await box.add(currentFollowUp);
          }

          const elapsed = Date.now() - rollStartedAt;
          if (elapsed < MIN_ROLL_MS) {
            await wait(MIN_ROLL_MS - elapsed);
          }
        }

        onCompleteRef.current(currentRollId);
      } catch (error) {
        console.error("Dice roll failed", error);
        setHasFailed(true);
        onErrorRef.current?.(currentRollId);
        onCompleteRef.current(currentRollId);
      }
    }

    void performRoll();

    return () => {
      if (!hasStarted) {
        cancelled = true;
        rolledIds.delete(currentRollId);
      }
    };
  }, [rollId, notation, followUpNotation]);

  if (hasFailed) {
    return (
      <div className="flex h-full w-full items-center justify-center text-sm text-muted">
        {t("sceneUnavailable")}
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      id={containerId}
      className="h-full min-h-[320px] w-full [&_canvas]:!h-full [&_canvas]:!w-full"
      aria-hidden="true"
    />
  );
}
