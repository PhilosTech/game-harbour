import {
  DEFAULT_LEVEL,
  SCALE_DIE_SIDES_BY_LEVEL,
  SKILL_DCS,
  SKILL_DIE_SIDES,
  STRENGTH_TRAIT_PREFIX,
  VARIABLE_KEY_PATTERN,
} from "./constants";
import type {
  CheckDefinition,
  Condition,
  Effect,
  GameStateTemplate,
  HiddenRow,
  OutcomeDefinition,
  VariableDefinition,
  VariableValue,
} from "./types";
import { coversHiddenDie } from "./hidden-event";
import { isValueValidFor } from "./variables";

export type ValidationCode =
  | "variable_key_invalid"
  | "variable_key_duplicate"
  | "counter_range_invalid"
  | "choice_options_invalid"
  | "initial_value_invalid"
  | "unknown_variable"
  | "add_on_non_counter"
  | "effect_value_invalid"
  | "condition_op_invalid"
  | "condition_value_invalid"
  | "check_group_duplicate"
  | "skill_die_invalid"
  | "skill_dc_invalid"
  | "scale_die_invalid"
  | "scale_has_bonus"
  | "unknown_trait"
  | "unknown_hero_slot"
  | "outcome_match_invalid"
  | "scale_ranges_overlap"
  | "ending_key_duplicate"
  | "fallback_count_invalid"
  | "fallback_has_conditions"
  | "tag_key_invalid"
  | "tag_key_duplicate"
  | "unknown_tag"
  | "relation_invalid"
  | "relation_duplicate"
  | "hidden_rows_invalid"
  | "hidden_effect_invalid"
  | "variable_never_changed"
  | "ending_uses_unchanged_variable";

export type ValidationIssue = {
  code: ValidationCode;
  /** Location in the template, e.g. "scenes[1].outcomes[0].effects[2]". */
  path: string;
  message: string;
};

export type ValidationResult = {
  /** Block saving / import. */
  errors: ValidationIssue[];
  /** Shown as a list, do not block. */
  warnings: ValidationIssue[];
};

const COUNTER_ONLY_OPS = new Set<Condition["op"]>(["gte", "lte", "gt", "lt"]);

function isInCounterRange(definition: VariableDefinition, value: VariableValue): boolean {
  if (typeof value !== "number" || !Number.isInteger(value)) return false;
  if (definition.minValue !== null && value < definition.minValue) return false;
  if (definition.maxValue !== null && value > definition.maxValue) return false;
  return true;
}

/** Strict fit: COUNTER within min..max, FLAG boolean, CHOICE one of the options. */
function fitsVariable(definition: VariableDefinition, value: VariableValue): boolean {
  return definition.kind === "COUNTER" ? isInCounterRange(definition, value) : isValueValidFor(definition, value);
}

export function validateGameState(template: GameStateTemplate): ValidationResult {
  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];
  const error = (code: ValidationCode, path: string, message: string) => errors.push({ code, path, message });

  const variables = new Map<string, VariableDefinition>();
  template.variables.forEach((variable, index) => {
    const path = `variables[${index}]`;
    if (!VARIABLE_KEY_PATTERN.test(variable.key)) {
      error("variable_key_invalid", path, `Variable key "${variable.key}" must be lowercase latin snake_case`);
    }
    if (variables.has(variable.key)) {
      error("variable_key_duplicate", path, `Variable key "${variable.key}" is used twice`);
    }
    variables.set(variable.key, variable);

    if (variable.kind === "COUNTER") {
      const { minValue, maxValue } = variable;
      if (minValue === null || maxValue === null || minValue > maxValue) {
        error("counter_range_invalid", path, `Counter "${variable.key}" needs min <= max`);
      }
    }
    if (variable.kind === "CHOICE") {
      const keys = (variable.options ?? []).map((option) => option.key);
      if (keys.length === 0 || new Set(keys).size !== keys.length) {
        error("choice_options_invalid", path, `Choice "${variable.key}" needs unique options`);
      }
    }
    if (!fitsVariable(variable, variable.initialValue)) {
      error("initial_value_invalid", path, `Initial value of "${variable.key}" does not fit its kind or range`);
    }
  });

  const changedKeys = new Set<string>();

  const checkEffect = (effect: Effect, path: string) => {
    const definition = variables.get(effect.variableKey);
    if (!definition) {
      error("unknown_variable", path, `Effect uses unknown variable "${effect.variableKey}"`);
      return;
    }
    changedKeys.add(definition.key);
    if (effect.op === "add") {
      if (definition.kind !== "COUNTER") {
        error("add_on_non_counter", path, `"add" works only on counters, "${definition.key}" is ${definition.kind}`);
      } else if (!Number.isInteger(effect.value) || effect.value === 0) {
        error("effect_value_invalid", path, `"add" on "${definition.key}" needs a non-zero integer`);
      }
      return;
    }
    if (!fitsVariable(definition, effect.value)) {
      error("effect_value_invalid", path, `Value ${String(effect.value)} does not fit "${definition.key}"`);
    }
  };

  const checkCondition = (condition: Condition, path: string) => {
    const definition = variables.get(condition.variableKey);
    if (!definition) {
      error("unknown_variable", path, `Condition uses unknown variable "${condition.variableKey}"`);
      return;
    }
    if (COUNTER_ONLY_OPS.has(condition.op) && definition.kind !== "COUNTER") {
      error("condition_op_invalid", path, `"${condition.op}" works only on counters, "${definition.key}" is ${definition.kind}`);
      return;
    }
    if (!fitsVariable(definition, condition.value)) {
      error("condition_value_invalid", path, `Value ${String(condition.value)} does not fit "${definition.key}"`);
    }
  };

  const traitKeys = new Set(template.traitKeys);
  const slotIds = new Set(template.heroSlots.map((slot) => slot.id));
  const slotKeys = new Set(template.heroSlots.map((slot) => slot.key));
  const skillTags = new Set(template.skillTags);
  const scaleDie = SCALE_DIE_SIDES_BY_LEVEL[template.level ?? DEFAULT_LEVEL];

  const isKnownTrait = (traitKey: string) =>
    traitKey.startsWith(STRENGTH_TRAIT_PREFIX)
      ? slotKeys.has(traitKey.slice(STRENGTH_TRAIT_PREFIX.length))
      : traitKeys.has(traitKey);

  const checkCheck = (check: CheckDefinition, path: string) => {
    if (check.mode === "SKILL") {
      if (check.die !== SKILL_DIE_SIDES) error("skill_die_invalid", path, `Skill checks use d20, got d${check.die}`);
      if (check.dc === null || !(SKILL_DCS as readonly number[]).includes(check.dc)) {
        error("skill_dc_invalid", path, `DC must be one of ${SKILL_DCS.join("/")}, got ${String(check.dc)}`);
      }
    } else {
      if (check.die !== scaleDie) error("scale_die_invalid", path, `Scale checks at this level use d${scaleDie}, got d${check.die}`);
      if (check.dc !== null || check.traitKey !== null) {
        error("scale_has_bonus", path, "Scale checks take no trait and no DC");
      }
    }
    if (check.traitKey !== null && !isKnownTrait(check.traitKey)) {
      error("unknown_trait", path, `Unknown trait "${check.traitKey}"`);
    }
    if (check.heroSlotId !== null && !slotIds.has(check.heroSlotId)) {
      error("unknown_hero_slot", path, `Unknown hero slot "${check.heroSlotId}"`);
    }
    if (check.favoredSlotId && !slotIds.has(check.favoredSlotId)) {
      error("unknown_hero_slot", path, `Unknown hero slot "${check.favoredSlotId}"`);
    }
    if (check.requiredTag && !skillTags.has(check.requiredTag)) {
      error("unknown_tag", path, `Unknown skill tag "${check.requiredTag}"`);
    }
  };

  const checkHiddenTable = (rows: HiddenRow[], path: string) => {
    if (!coversHiddenDie(rows)) error("hidden_rows_invalid", path, "Hidden event rows must cover 1..12 exactly once");
    rows.forEach((row, index) => {
      const rowPath = `${path}[${index}]`;
      const isSmall = row.effects.every((effect) => effect.op === "add" && Math.abs(effect.value) === 1);
      if (row.effects.length > 1 || !isSmall) {
        error("hidden_effect_invalid", rowPath, "A hidden event changes at most one counter by 1");
      }
      row.effects.forEach((effect, effectIndex) => checkEffect(effect, `${rowPath}.effects[${effectIndex}]`));
    });
  };

  (template.skillTags ?? []).forEach((key, index, all) => {
    const path = `skillTags[${index}]`;
    if (!VARIABLE_KEY_PATTERN.test(key)) error("tag_key_invalid", path, `Skill key "${key}" must be lowercase latin snake_case`);
    if (all.indexOf(key) !== index) error("tag_key_duplicate", path, `Skill key "${key}" is used twice`);
  });
  template.heroSlots.forEach((slot, index) => {
    for (const tag of slot.tags ?? []) {
      if (!skillTags.has(tag)) error("unknown_tag", `heroSlots[${index}]`, `Hero "${slot.key}" has unknown skill "${tag}"`);
    }
  });
  const pairs = new Set<string>();
  (template.relations ?? []).forEach(({ slotAId, slotBId }, index) => {
    const path = `relations[${index}]`;
    if (slotAId === slotBId || !slotIds.has(slotAId) || !slotIds.has(slotBId)) {
      error("relation_invalid", path, "A relation needs two different heroes of this game");
    }
    const pair = [slotAId, slotBId].sort().join("|");
    if (pairs.has(pair)) error("relation_duplicate", path, "This pair of heroes already has a relation");
    pairs.add(pair);
  });

  const checkOutcomeMatches = (outcomes: OutcomeDefinition[], checks: CheckDefinition[], scenePath: string) => {
    const checkByGroup = new Map(checks.map((check) => [check.group, check]));
    const rangesByGroup = new Map<string, { min: number; max: number; path: string }[]>();

    outcomes.forEach((outcome, index) => {
      const path = `${scenePath}.outcomes[${index}]`;
      const match = outcome.match;
      if (!match) return;
      const check = checkByGroup.get(outcome.group);
      if ("result" in match) {
        if (check?.mode !== "SKILL") {
          error("outcome_match_invalid", path, `Success/failure match needs a skill check in group "${outcome.group}"`);
        }
        return;
      }
      const valid =
        check?.mode === "SCALE" &&
        Number.isInteger(match.min) &&
        Number.isInteger(match.max) &&
        match.min >= 1 &&
        match.min <= match.max &&
        match.max <= check.die;
      if (!valid) {
        error("outcome_match_invalid", path, `Range ${match.min}-${match.max} needs a scale check in group "${outcome.group}" and must fit its die`);
        return;
      }
      const ranges = rangesByGroup.get(outcome.group) ?? [];
      for (const other of ranges) {
        if (match.min <= other.max && other.min <= match.max) {
          error("scale_ranges_overlap", path, `Range ${match.min}-${match.max} overlaps ${other.min}-${other.max} (${other.path})`);
        }
      }
      ranges.push({ ...match, path });
      rangesByGroup.set(outcome.group, ranges);
    });
  };

  template.scenes.forEach((scene, sceneIndex) => {
    const scenePath = `scenes[${sceneIndex}]`;
    const groups = new Set<string>();
    scene.checks.forEach((check, index) => {
      const path = `${scenePath}.checks[${index}]`;
      if (groups.has(check.group)) error("check_group_duplicate", path, `Group "${check.group}" already has a check`);
      groups.add(check.group);
      checkCheck(check, path);
    });
    scene.outcomes.forEach((outcome, index) => {
      outcome.effects.forEach((effect, effectIndex) =>
        checkEffect(effect, `${scenePath}.outcomes[${index}].effects[${effectIndex}]`),
      );
    });
    checkOutcomeMatches(scene.outcomes, scene.checks, scenePath);
    if (scene.hiddenTable) checkHiddenTable(scene.hiddenTable, `${scenePath}.hiddenTable`);
  });

  const endingKeys = new Set<string>();
  let fallbackCount = 0;
  template.endings.forEach((ending, index) => {
    const path = `endings[${index}]`;
    if (endingKeys.has(ending.key)) error("ending_key_duplicate", path, `Ending key "${ending.key}" is used twice`);
    endingKeys.add(ending.key);
    if (ending.isFallback) {
      fallbackCount += 1;
      if (ending.conditions.length > 0) error("fallback_has_conditions", path, "The fallback ending has no conditions");
    }
    ending.conditions.forEach((condition, conditionIndex) =>
      checkCondition(condition, `${path}.conditions[${conditionIndex}]`),
    );
  });
  if (template.endings.length > 0 && fallbackCount !== 1) {
    error("fallback_count_invalid", "endings", `Exactly one fallback ending is required, found ${fallbackCount}`);
  }

  template.variables.forEach((variable, index) => {
    if (!changedKeys.has(variable.key)) {
      warnings.push({
        code: "variable_never_changed",
        path: `variables[${index}]`,
        message: `No outcome changes "${variable.key}"`,
      });
    }
  });
  template.endings.forEach((ending, index) => {
    const unchanged = new Set(
      ending.conditions
        .map((condition) => condition.variableKey)
        .filter((key) => variables.has(key) && !changedKeys.has(key)),
    );
    for (const key of unchanged) {
      warnings.push({
        code: "ending_uses_unchanged_variable",
        path: `endings[${index}]`,
        message: `Ending "${ending.key}" depends on "${key}", which no outcome changes`,
      });
    }
  });

  return { errors, warnings };
}
