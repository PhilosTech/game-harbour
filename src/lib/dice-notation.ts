export function buildPredeterminedDiceNotation(
  count: number,
  sides: number,
  values: number[],
): string {
  return `${count}d${sides}@${values.join(",")}`;
}

/** Different dice in one throw, e.g. "1d4+1d6@2,4"; values follow the order of the dice. */
export function buildMixedDiceNotation(dice: { sides: number; value: number }[]): string {
  return `${dice.map((die) => `1d${die.sides}`).join("+")}@${dice.map((die) => die.value).join(",")}`;
}
