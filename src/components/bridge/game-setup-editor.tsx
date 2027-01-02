"use client";

import { SaveButton } from "@/ecosystems/living-chronicles/components/stages/save-button";
import {
  HERO_PRESETS,
  HERO_SIGNATURE_SUGGESTIONS,
  TRAIT_PRESETS,
  WEAKNESS_PRESETS,
} from "@/lib/game-presets";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import {
  collectReservedTraitKeys,
  collectUsedStrengthKeys,
  collectUsedWeaknessKeys,
  createEmptyHeroSlot,
  traitIdentityKey,
  type HeroSlotSetup,
} from "@/types/hero-slot-setup";
import { HeroNameFields } from "@/components/bridge/hero-name-fields";
import { ValidationIssueList } from "@/ecosystems/living-chronicles/components/editor/validation-issue-list";
import { BlockCheck } from "@/ecosystems/living-chronicles/components/generation/block-check";
import type { ImportProblem } from "@/ecosystems/living-chronicles/generation/types";
import { MinCounter } from "@/ecosystems/living-chronicles/components/stages/min-counter";
import { MIN_HEROES, MIN_TRAITS } from "@/ecosystems/living-chronicles/game-check/limits";
import { heroUsage, traitScenes } from "@/ecosystems/living-chronicles/game-check/usage";
import { useDirty } from "@/ecosystems/living-chronicles/hooks/use-dirty";
import { useUnsavedEntry } from "@/ecosystems/living-chronicles/hooks/use-unsaved";
import type { EditorGame, SetupLabel } from "@/ecosystems/living-chronicles/types/editor-game";
import type { ValidationIssueDto } from "@/ecosystems/living-chronicles/types/game-state-dto";
import { useConfirm } from "@/hooks/use-confirm";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";

type GameSetupEditorProps = {
  game: EditorGame;
  /** Found in the saved roles and traits. */
  problems: ImportProblem[];
  saveLabel: string;
  onSaved: (isMovingOn: boolean) => void;
};

function newId() {
  return `tmp-${Math.random().toString(36).slice(2, 9)}`;
}

type SlotRow = HeroSlotSetup & { clientId: string };

function pickIdentity(row: { id: string; key: string } | undefined) {
  return row ? { id: row.id, key: row.key } : {};
}
type TraitRow = SetupLabel & { clientId: string };

function validateHeroSlots(
  slots: HeroSlotSetup[],
  t: (key: string) => string,
): string | null {
  const strengthKeys = new Set<string>();
  const weaknessKeys = new Set<string>();

  for (const slot of slots) {
    if (!slot.strengthTraitRu && !slot.strengthTraitEn) {
      return t("strengthRequired");
    }
    if (!slot.weaknessTraitRu && !slot.weaknessTraitEn) {
      return t("weaknessRequired");
    }

    const strengthKey = traitIdentityKey(
      slot.strengthTraitRu,
      slot.strengthTraitEn,
    );
    const weaknessKey = traitIdentityKey(
      slot.weaknessTraitRu,
      slot.weaknessTraitEn,
    );

    if (strengthKey === weaknessKey) {
      return t("strengthWeaknessSame");
    }
    if (strengthKeys.has(strengthKey)) {
      return t("duplicateStrength");
    }
    if (weaknessKeys.has(weaknessKey)) {
      return t("duplicateWeakness");
    }
    strengthKeys.add(strengthKey);
    weaknessKeys.add(weaknessKey);
  }

  return null;
}

export function GameSetupEditor({
  game,
  problems,
  saveLabel,
  onSaved,
}: GameSetupEditorProps) {
  const t = useTranslations("bridge");
  const te = useTranslations("gameEditor");
  const locale = useLocale();
  const confirm = useConfirm();
  const ts = useTranslations("stages");
  const [heroSlots, setHeroSlots] = useState<SlotRow[]>(
    game.heroSlots.map((slot) => ({ ...slot, clientId: newId() })),
  );
  const [traits, setTraits] = useState<TraitRow[]>(
    game.traits.map((trait) => ({ ...trait, clientId: newId() })),
  );
  const [traitPointsPerStat, setTraitPointsPerStat] = useState(
    game.traitPointsPerStat,
  );
  const [defaultStrengthValue, setDefaultStrengthValue] = useState(
    game.defaultStrengthValue,
  );
  const [defaultWeaknessValue, setDefaultWeaknessValue] = useState(
    game.defaultWeaknessValue,
  );
  const [isRoleless, setIsRoleless] = useState(game.isWithoutRoles);
  const isWithoutRoles = isRoleless && heroSlots.length === 0;
  const [traitNotice, setTraitNotice] = useState<string | null>(null);
  const [customHero, setCustomHero] = useState("");
  const [customTrait, setCustomTrait] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [issues, setIssues] = useState<ValidationIssueDto[]>([]);
  const [success, setSuccess] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const addHeroPreset = (key: string, labelRu: string, labelEn: string) => {
    const slot = createEmptyHeroSlot(
      labelRu,
      labelEn,
      defaultStrengthValue,
      defaultWeaknessValue,
    );
    const suggestion = HERO_SIGNATURE_SUGGESTIONS[key];
    if (suggestion) {
      slot.strengthTraitRu = suggestion.strength.labelRu;
      slot.strengthTraitEn = suggestion.strength.labelEn;
      slot.weaknessTraitRu = suggestion.weakness.labelRu;
      slot.weaknessTraitEn = suggestion.weakness.labelEn;
    }
    setHeroSlots((rows) => [...rows, { ...slot, clientId: newId() }]);
  };

  const addCustomHero = () => {
    const trimmed = customHero.trim();
    if (!trimmed) return;
    addHeroPreset("custom", trimmed, trimmed);
    setCustomHero("");
  };

  const updateHeroSlot = (clientId: string, patch: Partial<HeroSlotSetup>) => {
    setHeroSlots((rows) =>
      rows.map((row) =>
        row.clientId === clientId ? { ...row, ...patch } : row,
      ),
    );
  };

  const applyStrengthPreset = (
    clientId: string,
    labelRu: string,
    labelEn: string,
  ) => {
    updateHeroSlot(clientId, {
      strengthTraitRu: labelRu,
      strengthTraitEn: labelEn,
    });
  };

  const applyWeaknessPreset = (
    clientId: string,
    labelRu: string,
    labelEn: string,
  ) => {
    updateHeroSlot(clientId, {
      weaknessTraitRu: labelRu,
      weaknessTraitEn: labelEn,
    });
  };

  const addTraitPreset = (labelRu: string, labelEn: string) => {
    setTraits((rows) => [...rows, { labelRu, labelEn, clientId: newId() }]);
  };

  const addCustomTrait = () => {
    const trimmed = customTrait.trim();
    if (!trimmed) return;
    addTraitPreset(trimmed, trimmed);
    setCustomTrait("");
  };

  const removeHero = async (slot: SlotRow) => {
    const usage = heroUsage(game, slot);
    const isUsed = Object.values(usage).some((count) => count > 0);
    const name = pickLocalizedGameText(locale, slot.labelRu, slot.labelEn);
    if (isUsed) {
      const text = ts("removeHero", { name, ...usage });
      if (!(await confirm({ text, confirmLabel: t("delete"), isDanger: true }))) return;
    }
    setHeroSlots((rows) => rows.filter((row) => row.clientId !== slot.clientId));
  };

  const removeTrait = (trait: TraitRow) => {
    const scenes = traitScenes(game, trait.key);
    if (scenes.length > 0) {
      const name = pickLocalizedGameText(locale, trait.labelRu, trait.labelEn);
      setTraitNotice(ts("traitInUse", { name, scenes: scenes.join(", ") }));
      return;
    }
    setTraitNotice(null);
    setTraits((rows) => rows.filter((row) => row.clientId !== trait.clientId));
  };

  const hasEnoughHeroes = isWithoutRoles || heroSlots.length >= MIN_HEROES;
  const hasEnoughTraits = traits.length >= MIN_TRAITS;
  const findError = (): string | null => {
    if (!hasEnoughHeroes) return ts("heroesMin", { count: heroSlots.length, min: MIN_HEROES });
    if (!hasEnoughTraits) return t("traitsMinThree");
    return validateHeroSlots(heroSlots, t);
  };

  const draft = {
    heroSlots,
    traits,
    traitPointsPerStat,
    defaultStrengthValue,
    defaultWeaknessValue,
    isWithoutRoles,
  };
  const { isDirty, markSaved } = useDirty(draft);

  const submit = async (): Promise<boolean> => {
    setIssues([]);
    setSuccess(false);
    const invalid = findError();
    setError(invalid);
    if (invalid) return false;

    setIsSaving(true);

    try {
      const response = await fetch(`/api/games/${game.id}/setup`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          isWithoutRoles,
          traitPointsPerStat,
          defaultStrengthValue,
          defaultWeaknessValue,
          heroSlots: heroSlots.map(
            ({
              id,
              labelRu,
              labelEn,
              strengthTraitRu,
              strengthTraitEn,
              strengthValue,
              weaknessTraitRu,
              weaknessTraitEn,
              weaknessValue,
            }) => ({
              id,
              labelRu,
              labelEn,
              strengthTraitRu,
              strengthTraitEn,
              strengthValue,
              weaknessTraitRu,
              weaknessTraitEn,
              weaknessValue,
            }),
          ),
          traits: traits.map(({ id, labelRu, labelEn }) => ({
            id,
            labelRu,
            labelEn,
          })),
        }),
      });

      if (!response.ok) {
        const data = (await response.json()) as {
          error?: string;
          code?: string;
          issues?: ValidationIssueDto[];
        };
        const code = data.code;
        if (code === "DUPLICATE_STRENGTH") {
          setError(t("duplicateStrength"));
          return false;
        }
        if (code === "DUPLICATE_WEAKNESS") {
          setError(t("duplicateWeakness"));
          return false;
        }
        if (code === "STRENGTH_WEAKNESS_SAME") {
          setError(t("strengthWeaknessSame"));
          return false;
        }
        if (code === "STATE_INVALID") {
          setIssues(data.issues ?? []);
          setError(te("errors.SETUP_BREAKS_CHECKS"));
          return false;
        }
        setError(data.error ?? t("saveFailed"));
        return false;
      }

      // Rows come back in order; keeping their ids makes the next save an update.
      const saved = (await response.json()) as {
        heroSlots: { id: string; key: string }[];
        traits: { id: string; key: string }[];
      };
      const next = {
        heroSlots: heroSlots.map((row, index) => ({ ...row, ...pickIdentity(saved.heroSlots[index]) })),
        traits: traits.map((row, index) => ({ ...row, ...pickIdentity(saved.traits[index]) })),
      };
      setHeroSlots(next.heroSlots);
      setTraits(next.traits);
      markSaved({ ...draft, ...next });
      setSuccess(true);
      return true;
    } catch {
      setError(t("saveFailed"));
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const save = async (isMovingOn: boolean) => {
    const ok = await submit();
    if (ok) onSaved(isMovingOn);
    return ok;
  };
  useUnsavedEntry("heroes", { isDirty, canSave: findError() === null, save: () => save(false) });

  const reservedTraitKeys = useMemo(
    () => collectReservedTraitKeys(heroSlots),
    [heroSlots],
  );
  const addedTraitKeys = useMemo(
    () =>
      new Set(
        traits.map((trait) => traitIdentityKey(trait.labelRu, trait.labelEn)),
      ),
    [traits],
  );

  const isTraitPresetDisabled = (labelRu: string, labelEn: string) => {
    const key = traitIdentityKey(labelRu, labelEn);
    return reservedTraitKeys.has(key) || addedTraitKeys.has(key);
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap gap-x-6 gap-y-1">
        <MinCounter
          isEnough={hasEnoughHeroes}
          text={isWithoutRoles ? ts("withoutRoles") : ts("heroCount", { count: heroSlots.length, min: MIN_HEROES })}
        />
        <MinCounter
          isEnough={hasEnoughTraits}
          text={ts("traitCount", { count: traits.length, min: MIN_TRAITS })}
        />
      </div>

      <div className="space-y-3">
        <h3 className="text-sm font-medium">{t("heroSlots")}</h3>
        <p className="text-xs text-muted">{t("heroSlotsHint")}</p>
        <div className="flex flex-wrap gap-3 text-xs text-muted">
          <label className="flex items-center gap-2">
            <span>{t("defaultStrengthValue")}</span>
            <input
              type="number"
              min={1}
              max={10}
              value={defaultStrengthValue}
              onChange={(event) =>
                setDefaultStrengthValue(Number(event.target.value))
              }
              className="min-h-9 w-16 rounded-lg border border-border bg-background px-2 outline-none focus:border-accent"
            />
          </label>
          <label className="flex items-center gap-2">
            <span>{t("defaultWeaknessValue")}</span>
            <input
              type="number"
              min={1}
              max={5}
              value={defaultWeaknessValue}
              onChange={(event) =>
                setDefaultWeaknessValue(Number(event.target.value))
              }
              className="min-h-9 w-16 rounded-lg border border-border bg-background px-2 outline-none focus:border-accent"
            />
          </label>
        </div>
        <div className="flex flex-wrap gap-2">
          {HERO_PRESETS.map((preset) => (
            <button
              key={preset.key}
              type="button"
              onClick={() =>
                addHeroPreset(preset.key, preset.labelRu, preset.labelEn)
              }
              className="min-h-9 rounded-lg border border-border px-3 text-xs hover:border-accent"
            >
              + {pickLocalizedGameText(locale, preset.labelRu, preset.labelEn)}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <input
            value={customHero}
            onChange={(event) => setCustomHero(event.target.value)}
            placeholder={t("customHeroPlaceholder")}
            maxLength={80}
            className="min-h-11 min-w-0 flex-1 rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-accent"
          />
          <button
            type="button"
            onClick={addCustomHero}
            className="min-h-11 shrink-0 rounded-xl border border-border px-4 text-sm hover:border-accent"
          >
            {t("add")}
          </button>
        </div>
        {heroSlots.length === 0 ? (
          <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-border p-3">
            <input
              type="checkbox"
              checked={isRoleless}
              onChange={(event) => setIsRoleless(event.target.checked)}
            />
            <span>
              <span className="block text-sm font-medium">{ts("withoutRoles")}</span>
              <span className="block text-xs text-muted">{ts("withoutRolesHint")}</span>
            </span>
          </label>
        ) : (
          <ul className="space-y-3">
            {heroSlots.map((slot, index) => {
              const usedStrengthKeys = collectUsedStrengthKeys(
                heroSlots,
                slot.clientId,
              );
              const usedWeaknessKeys = collectUsedWeaknessKeys(
                heroSlots,
                slot.clientId,
              );
              const selectedStrengthKey = traitIdentityKey(
                slot.strengthTraitRu,
                slot.strengthTraitEn,
              );
              const selectedWeaknessKey = traitIdentityKey(
                slot.weaknessTraitRu,
                slot.weaknessTraitEn,
              );

              return (
                <li
                  key={slot.clientId}
                  className="space-y-3 rounded-xl border border-border p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium">
                      {index + 1}.{" "}
                      {pickLocalizedGameText(
                        locale,
                        slot.labelRu,
                        slot.labelEn,
                      )}
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setHeroSlots((rows) => [
                            ...rows,
                            {
                              ...slot,
                              id: undefined,
                              key: undefined,
                              clientId: newId(),
                            },
                          ])
                        }
                        className="text-xs text-muted hover:text-foreground"
                      >
                        {t("duplicate")}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeHero(slot)}
                        className="text-xs text-red-300 hover:text-red-200"
                      >
                        {t("delete")}
                      </button>
                    </div>
                  </div>

                  <HeroNameFields
                    labelRu={slot.labelRu}
                    labelEn={slot.labelEn}
                    onChange={(patch) => updateHeroSlot(slot.clientId, patch)}
                  />

                  <div className="space-y-2">
                    <p className="text-xs font-medium text-emerald-300">
                      {t("heroStrength")}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {TRAIT_PRESETS.map((preset) => {
                        const presetKey = traitIdentityKey(
                          preset.labelRu,
                          preset.labelEn,
                        );
                        const isSelected = presetKey === selectedStrengthKey;
                        const isTaken = usedStrengthKeys.has(presetKey);
                        return (
                          <button
                            key={preset.key}
                            type="button"
                            disabled={isTaken}
                            title={
                              isTaken ? t("traitReservedForHero") : undefined
                            }
                            onClick={() =>
                              applyStrengthPreset(
                                slot.clientId,
                                preset.labelRu,
                                preset.labelEn,
                              )
                            }
                            className={`min-h-8 rounded-lg border px-2 text-xs disabled:cursor-not-allowed disabled:opacity-40 ${
                              isSelected
                                ? "border-emerald-400 bg-emerald-950/30"
                                : "border-border hover:border-emerald-400/60"
                            }`}
                          >
                            {pickLocalizedGameText(
                              locale,
                              preset.labelRu,
                              preset.labelEn,
                            )}
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <input
                        value={slot.strengthTraitRu}
                        onChange={(event) =>
                          updateHeroSlot(slot.clientId, {
                            strengthTraitRu: event.target.value,
                          })
                        }
                        placeholder={t("strengthRuPlaceholder")}
                        maxLength={80}
                        className="min-h-10 flex-1 rounded-lg border border-border bg-background px-3 text-xs outline-none focus:border-accent"
                      />
                      <input
                        value={slot.strengthTraitEn}
                        onChange={(event) =>
                          updateHeroSlot(slot.clientId, {
                            strengthTraitEn: event.target.value,
                          })
                        }
                        placeholder={t("strengthEnPlaceholder")}
                        maxLength={80}
                        className="min-h-10 flex-1 rounded-lg border border-border bg-background px-3 text-xs outline-none focus:border-accent"
                      />
                      <input
                        type="number"
                        min={1}
                        max={10}
                        value={slot.strengthValue}
                        onChange={(event) =>
                          updateHeroSlot(slot.clientId, {
                            strengthValue: Number(event.target.value),
                          })
                        }
                        aria-label={t("strengthValue")}
                        className="min-h-10 w-16 rounded-lg border border-border bg-background px-2 text-xs outline-none focus:border-accent"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs font-medium text-amber-300">
                      {t("heroWeakness")}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {WEAKNESS_PRESETS.map((preset) => {
                        const presetKey = traitIdentityKey(
                          preset.labelRu,
                          preset.labelEn,
                        );
                        const isSelected = presetKey === selectedWeaknessKey;
                        const isTaken = usedWeaknessKeys.has(presetKey);
                        return (
                          <button
                            key={preset.key}
                            type="button"
                            disabled={isTaken}
                            title={
                              isTaken ? t("traitReservedForHero") : undefined
                            }
                            onClick={() =>
                              applyWeaknessPreset(
                                slot.clientId,
                                preset.labelRu,
                                preset.labelEn,
                              )
                            }
                            className={`min-h-8 rounded-lg border px-2 text-xs disabled:cursor-not-allowed disabled:opacity-40 ${
                              isSelected
                                ? "border-amber-400 bg-amber-950/30"
                                : "border-border hover:border-amber-400/60"
                            }`}
                          >
                            {pickLocalizedGameText(
                              locale,
                              preset.labelRu,
                              preset.labelEn,
                            )}
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <input
                        value={slot.weaknessTraitRu}
                        onChange={(event) =>
                          updateHeroSlot(slot.clientId, {
                            weaknessTraitRu: event.target.value,
                          })
                        }
                        placeholder={t("weaknessRuPlaceholder")}
                        maxLength={80}
                        className="min-h-10 flex-1 rounded-lg border border-border bg-background px-3 text-xs outline-none focus:border-accent"
                      />
                      <input
                        value={slot.weaknessTraitEn}
                        onChange={(event) =>
                          updateHeroSlot(slot.clientId, {
                            weaknessTraitEn: event.target.value,
                          })
                        }
                        placeholder={t("weaknessEnPlaceholder")}
                        maxLength={80}
                        className="min-h-10 flex-1 rounded-lg border border-border bg-background px-3 text-xs outline-none focus:border-accent"
                      />
                      <input
                        type="number"
                        min={1}
                        max={5}
                        value={slot.weaknessValue}
                        onChange={(event) =>
                          updateHeroSlot(slot.clientId, {
                            weaknessValue: Number(event.target.value),
                          })
                        }
                        aria-label={t("weaknessValue")}
                        className="min-h-10 w-16 rounded-lg border border-border bg-background px-2 text-xs outline-none focus:border-accent"
                      />
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="space-y-3">
        <h3 className="text-sm font-medium">{t("traits")}</h3>
        <p className="text-xs text-muted">
          {t("traitsHint", { min: 3, max: traitPointsPerStat })}
        </p>
        <p className="text-xs text-muted">{t("traitsRandomHint")}</p>
        <div className="flex flex-wrap gap-2">
          {TRAIT_PRESETS.map((preset) => {
            const isDisabled = isTraitPresetDisabled(
              preset.labelRu,
              preset.labelEn,
            );
            const isReserved = reservedTraitKeys.has(
              traitIdentityKey(preset.labelRu, preset.labelEn),
            );
            return (
              <button
                key={preset.key}
                type="button"
                disabled={isDisabled}
                title={
                  isReserved
                    ? t("traitReservedForHero")
                    : isDisabled
                      ? t("traitAlreadyAdded")
                      : undefined
                }
                onClick={() => addTraitPreset(preset.labelRu, preset.labelEn)}
                className="min-h-9 rounded-lg border border-border px-3 text-xs hover:border-accent disabled:cursor-not-allowed disabled:opacity-40"
              >
                +{" "}
                {pickLocalizedGameText(locale, preset.labelRu, preset.labelEn)}
              </button>
            );
          })}
        </div>
        <div className="flex gap-2">
          <input
            value={customTrait}
            onChange={(event) => setCustomTrait(event.target.value)}
            placeholder={t("customTraitPlaceholder")}
            maxLength={80}
            className="min-h-11 min-w-0 flex-1 rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-accent"
          />
          <button
            type="button"
            onClick={addCustomTrait}
            className="min-h-11 shrink-0 rounded-xl border border-border px-4 text-sm hover:border-accent"
          >
            {t("add")}
          </button>
        </div>
        <label className="block space-y-2">
          <span className="text-xs text-muted">{t("traitPointsPerStat")}</span>
          <input
            type="number"
            min={1}
            max={3}
            value={traitPointsPerStat}
            onChange={(event) =>
              setTraitPointsPerStat(Number(event.target.value))
            }
            className="min-h-11 w-28 rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-accent"
          />
        </label>
        {traitNotice ? (
          <p role="alert" className="text-sm text-amber-300">
            {traitNotice}
          </p>
        ) : null}
        {traits.length === 0 ? (
          <p className="text-xs text-muted">{t("noTraitsYet")}</p>
        ) : (
          <ul className="space-y-2">
            {traits.map((trait, index) => (
              <li
                key={trait.clientId}
                className="flex items-center justify-between gap-2 rounded-xl border border-border px-3 py-2 text-sm"
              >
                <span>
                  {index + 1}.{" "}
                  {pickLocalizedGameText(locale, trait.labelRu, trait.labelEn)}
                </span>
                <button
                  type="button"
                  onClick={() => removeTrait(trait)}
                  className="text-xs text-red-300 hover:text-red-200"
                >
                  {t("delete")}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <SaveButton
        isSaving={isSaving}
        onClick={() => void save(true)}
        className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border px-5 text-sm font-medium hover:border-accent disabled:opacity-60"
      >
        {saveLabel}
      </SaveButton>

      {error ? (
        <p className="text-sm text-red-400" role="alert">
          {error}
        </p>
      ) : null}
      <ValidationIssueList issues={issues} tone="error" />
      {success ? (
        <p className="text-sm text-emerald-300" role="status">
          {t("saveSuccess")}
        </p>
      ) : null}
      <BlockCheck problems={problems} />
    </section>
  );
}
