"use client";

import {
  GameSetupEditor,
  type SetupLabel,
} from "@/components/bridge/game-setup-editor";
import { AddOnsPanel } from "@/ecosystems/living-chronicles/components/add-ons/add-ons-panel";
import { gameLanguages } from "@/ecosystems/living-chronicles/add-ons/story";
import type { GameAddOnsDto } from "@/ecosystems/living-chronicles/add-ons/types";
import { GenerationPanel } from "@/ecosystems/living-chronicles/components/generation/generation-panel";
import { toGenerationGameData } from "@/ecosystems/living-chronicles/generation/draft/game-data";
import { checkSetupBlock, checkSkillsBlock } from "@/ecosystems/living-chronicles/generation/preflight";
import { DiceEditor } from "@/ecosystems/living-chronicles/components/editor/dice-editor";
import { GameStateEditor } from "@/ecosystems/living-chronicles/components/editor/game-state-editor";
import { countSceneImages } from "@/ecosystems/living-chronicles/lib/editor-rows";
import { SceneCard } from "@/ecosystems/living-chronicles/components/editor/scene-card";
import type {
  EditorSceneDto,
  GameDiceDto,
  GameStateDto,
  GenerationSettings,
} from "@/ecosystems/living-chronicles/types/game-state-dto";
import type { HeroSlotSetup } from "@/types/hero-slot-setup";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useMemo, useState } from "react";

type GameEditorProps = {
  gameId: string;
  titleRu: string;
  titleEn: string;
  descriptionRu: string;
  descriptionEn: string;
  masterNotes: string;
  heroSlots: HeroSlotSetup[];
  traits: SetupLabel[];
  traitPointsPerStat: number;
  defaultStrengthValue?: number;
  defaultWeaknessValue?: number;
  scenes: EditorSceneDto[];
  gameState: GameStateDto;
  dice: GameDiceDto;
  generationSettings: GenerationSettings;
  addOns: GameAddOnsDto;
};

function hasEnglishText(...values: string[]) {
  return values.some((value) => value.trim().length > 0);
}

function hasRussianText(...values: string[]) {
  return values.some((value) => value.trim().length > 0);
}

export function GameEditor({
  gameId,
  titleRu,
  titleEn,
  descriptionRu,
  descriptionEn,
  masterNotes,
  heroSlots,
  traits,
  traitPointsPerStat,
  defaultStrengthValue,
  defaultWeaknessValue,
  scenes: initialScenes,
  gameState,
  dice,
  generationSettings,
  addOns,
}: GameEditorProps) {
  const t = useTranslations("bridge");
  const router = useRouter();
  const [scenes, setScenes] = useState(initialScenes);
  const [metaError, setMetaError] = useState<string | null>(null);

  useEffect(() => {
    setScenes(initialScenes);
  }, [initialScenes]);
  const [metaSuccess, setMetaSuccess] = useState(false);
  const [isSavingMeta, setIsSavingMeta] = useState(false);
  const [useEnglish, setUseEnglish] = useState(
    hasEnglishText(titleEn, descriptionEn),
  );
  const [useRussian, setUseRussian] = useState(
    hasRussianText(titleRu, descriptionRu),
  );

  const stateLanguages = useMemo(() => {
    const ru = hasRussianText(titleRu, descriptionRu);
    const en = hasEnglishText(titleEn, descriptionEn);
    return ru || en ? { ru, en } : { ru: true, en: true };
  }, [titleRu, titleEn, descriptionRu, descriptionEn]);

  // Only saved hero slots and traits can be linked to tasks, checks and relations.
  const savedHeroes = useMemo(
    () => heroSlots.flatMap((slot) => (slot.id && slot.key ? [{ ...slot, id: slot.id, key: slot.key }] : [])),
    [heroSlots],
  );
  const sceneContext = useMemo(
    () => ({
      variables: gameState.variables,
      heroSlots: savedHeroes,
      skills: dice.skills,
      traits: traits.flatMap((trait) =>
        trait.id && trait.key ? [{ ...trait, id: trait.id, key: trait.key }] : [],
      ),
      level: generationSettings.level,
    }),
    [gameState.variables, savedHeroes, traits, dice.skills, generationSettings.level],
  );

  const generationData = useMemo(
    () =>
      toGenerationGameData({
        titleRu,
        titleEn,
        descriptionRu,
        descriptionEn,
        masterNotes,
        heroSlots,
        traits,
        skills: dice.skills,
        addOns: addOns.addOns,
      }),
    [titleRu, titleEn, descriptionRu, descriptionEn, masterNotes, heroSlots, traits, dice.skills, addOns.addOns],
  );

  const addOnStory = useMemo(
    () => ({
      variables: gameState.variables,
      endings: gameState.endings,
      scenes,
      heroes: savedHeroes,
      traitKeys: traits.flatMap((trait) => (trait.key ? [trait.key] : [])),
      languages: gameLanguages({ titleRu, titleEn }),
    }),
    [gameState, scenes, savedHeroes, traits, titleRu, titleEn],
  );

  const saveMetadata = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMetaError(null);
    setMetaSuccess(false);

    if (!useEnglish && !useRussian) {
      setMetaError(t("languageRequired"));
      return;
    }

    const formData = new FormData(event.currentTarget);
    const payload = {
      titleEn: useEnglish ? String(formData.get("titleEn") ?? "").trim() : "",
      descriptionEn: useEnglish
        ? String(formData.get("descriptionEn") ?? "").trim()
        : "",
      titleRu: useRussian ? String(formData.get("titleRu") ?? "").trim() : "",
      descriptionRu: useRussian
        ? String(formData.get("descriptionRu") ?? "").trim()
        : "",
      masterNotes: String(formData.get("masterNotes") ?? "").trim(),
    };

    if (useEnglish && (!payload.titleEn || !payload.descriptionEn)) {
      setMetaError(t("englishIncomplete"));
      return;
    }

    if (useRussian && (!payload.titleRu || !payload.descriptionRu)) {
      setMetaError(t("russianIncomplete"));
      return;
    }

    setIsSavingMeta(true);

    try {
      const response = await fetch(`/api/games/${gameId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const data = (await response.json()) as {
          code?: string;
          error?: string;
        };
        setMetaError(
          data.code
            ? t(`gameErrors.${data.code}`)
            : (data.error ?? t("saveFailed")),
        );
        return;
      }

      setMetaSuccess(true);
      router.refresh();
    } catch {
      setMetaError(t("saveFailed"));
    } finally {
      setIsSavingMeta(false);
    }
  };

  return (
    <div className="space-y-8">
      <section className="space-y-4 rounded-2xl border border-border bg-card p-5">
        <h2 className="text-lg font-semibold">{t("editGameDetails")}</h2>
        <form onSubmit={saveMetadata} className="space-y-4">
          <p className="text-sm text-muted">{t("languageSectionsHint")}</p>

          <section className="space-y-3 rounded-xl border border-border p-4">
            <label className="flex cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                checked={useEnglish}
                onChange={() => {
                  if (useEnglish && !useRussian) return;
                  setUseEnglish((value) => !value);
                }}
                aria-label={t("includeEnglish")}
              />
              <span className="text-sm font-medium">{t("englishSection")}</span>
            </label>
            {useEnglish ? (
              <div className="space-y-3 pl-7">
                <label className="block space-y-2">
                  <span className="text-sm text-muted">{t("titleEn")}</span>
                  <input
                    name="titleEn"
                    defaultValue={titleEn}
                    maxLength={120}
                    className="min-h-11 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-accent"
                  />
                </label>
                <label className="block space-y-2">
                  <span className="text-sm text-muted">
                    {t("descriptionEn")}
                  </span>
                  <textarea
                    name="descriptionEn"
                    defaultValue={descriptionEn}
                    rows={3}
                    maxLength={2000}
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-accent"
                  />
                </label>
              </div>
            ) : null}
          </section>

          <section className="space-y-3 rounded-xl border border-border p-4">
            <label className="flex cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                checked={useRussian}
                onChange={() => {
                  if (useRussian && !useEnglish) return;
                  setUseRussian((value) => !value);
                }}
                aria-label={t("includeRussian")}
              />
              <span className="text-sm font-medium">{t("russianSection")}</span>
            </label>
            {useRussian ? (
              <div className="space-y-3 pl-7">
                <label className="block space-y-2">
                  <span className="text-sm text-muted">{t("titleRu")}</span>
                  <input
                    name="titleRu"
                    defaultValue={titleRu}
                    maxLength={120}
                    className="min-h-11 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-accent"
                  />
                </label>
                <label className="block space-y-2">
                  <span className="text-sm text-muted">
                    {t("descriptionRu")}
                  </span>
                  <textarea
                    name="descriptionRu"
                    defaultValue={descriptionRu}
                    rows={3}
                    maxLength={2000}
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-accent"
                  />
                </label>
              </div>
            ) : null}
          </section>

          <label className="block space-y-2">
            <span className="text-sm font-medium">{t("masterNotes")}</span>
            <p className="text-xs text-muted">{t("masterNotesHint")}</p>
            <textarea
              name="masterNotes"
              defaultValue={masterNotes}
              rows={6}
              placeholder={t("masterNotesPlaceholder")}
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-accent"
            />
          </label>

          <button
            type="submit"
            disabled={isSavingMeta}
            className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border px-5 text-sm font-medium hover:border-accent disabled:opacity-60"
          >
            {isSavingMeta ? "..." : t("saveChanges")}
          </button>

          {metaError ? (
            <p className="text-sm text-red-400" role="alert">
              {metaError}
            </p>
          ) : null}
          {metaSuccess ? (
            <p className="text-sm text-emerald-300" role="status">
              {t("saveSuccess")}
            </p>
          ) : null}
        </form>
      </section>

      <GameSetupEditor
        gameId={gameId}
        initialHeroSlots={heroSlots}
        initialTraits={traits}
        initialTraitPointsPerStat={traitPointsPerStat}
        initialDefaultStrengthValue={defaultStrengthValue}
        initialDefaultWeaknessValue={defaultWeaknessValue}
        problems={checkSetupBlock(generationData)}
      />

      <GameStateEditor
        gameId={gameId}
        initialState={gameState}
        languages={stateLanguages}
      />

      <DiceEditor
        gameId={gameId}
        initialDice={dice}
        heroes={savedHeroes}
        languages={stateLanguages}
        problems={checkSkillsBlock(generationData)}
      />

      <GenerationPanel
        gameId={gameId}
        gameData={generationData}
        initialSettings={generationSettings}
        existingSceneCount={scenes.length}
        existingImageCount={scenes.reduce((sum, scene) => sum + countSceneImages(scene), 0)}
      />

      <AddOnsPanel
        gameId={gameId}
        saved={addOns}
        story={addOnStory}
        gameData={generationData}
        params={generationSettings}
      />

      <section className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold">{t("savedScenes")}</h2>
          <p className="text-sm text-muted">{t("savedScenesHint")}</p>
        </div>

        {scenes.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border p-5 text-sm text-muted">
            {t("noScenesYet")}
          </p>
        ) : (
          <ul className="space-y-4">
            {scenes.map((scene) => (
              <SceneCard
                key={scene.id}
                gameId={gameId}
                scene={scene}
                context={sceneContext}
                onUpdated={(updated) => {
                  setScenes((current) =>
                    current.map((item) =>
                      item.id === updated.id ? updated : item,
                    ),
                  );
                  router.refresh();
                }}
                onDeleted={(sceneId) => {
                  setScenes((current) =>
                    current.filter((item) => item.id !== sceneId),
                  );
                  router.refresh();
                }}
              />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
