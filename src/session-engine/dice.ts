export function rollD20(): number {
  return rollDie(20);
}

export function rollDie(sides: number): number {
  if (!Number.isInteger(sides) || sides < 2) {
    throw new Error("Die must have at least 2 sides");
  }
  return Math.floor(Math.random() * sides) + 1;
}

export function resolveRoll(
  natural: number,
  modifier: number,
  dc: number,
): {
  natural: number;
  modifier: number;
  total: number;
  dc: number;
  success: boolean;
} {
  const total = natural + modifier;
  return {
    natural,
    modifier,
    total,
    dc,
    success: total >= dc,
  };
}
