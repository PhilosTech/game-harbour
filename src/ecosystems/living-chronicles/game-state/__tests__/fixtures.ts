import type { EndingDefinition, GameStateTemplate, VariableDefinition } from "../types";

/** Trimmed "Point of no return": Heat, Evidence, Fuel, Korhonen trust. */
export const heat: VariableDefinition = {
  key: "heat",
  kind: "COUNTER",
  minValue: 0,
  maxValue: 6,
  initialValue: 6,
  options: null,
};

export const evidence: VariableDefinition = {
  key: "evidence",
  kind: "COUNTER",
  minValue: 0,
  maxValue: 3,
  initialValue: 0,
  options: null,
};

export const fuel: VariableDefinition = {
  key: "fuel",
  kind: "CHOICE",
  minValue: null,
  maxValue: null,
  initialValue: "none",
  options: [
    { key: "none", labelRu: "Не выбрано", labelEn: "Not chosen" },
    { key: "heating", labelRu: "Обогрев", labelEn: "Heating" },
    { key: "relay", labelRu: "Ретранслятор", labelEn: "Relay" },
  ],
};

export const trusted: VariableDefinition = {
  key: "trusted",
  kind: "FLAG",
  minValue: null,
  maxValue: null,
  initialValue: false,
  options: null,
};

export const definitions = [heat, evidence, fuel, trusted];

export const endings: EndingDefinition[] = [
  {
    key: "a_exposed",
    order: 0,
    isFallback: false,
    conditions: [
      { variableKey: "evidence", op: "gte", value: 2 },
      { variableKey: "fuel", op: "eq", value: "relay" },
    ],
  },
  {
    key: "b_survived",
    order: 1,
    isFallback: false,
    conditions: [
      { variableKey: "heat", op: "gte", value: 3 },
      { variableKey: "fuel", op: "eq", value: "heating" },
    ],
  },
  { key: "c_lost", order: 2, isFallback: true, conditions: [] },
];

export function validTemplate(): GameStateTemplate {
  return {
    level: null,
    variables: structuredClone(definitions),
    endings: structuredClone(endings),
    traitKeys: ["tech", "languages"],
    heroSlots: [
      { id: "slot-engineer", key: "engineer" },
      { id: "slot-doctor", key: "doctor" },
    ],
    scenes: [
      {
        key: "terminal",
        checks: [
          { id: "c1", order: 0, group: "roll", mode: "SKILL", die: 20, traitKey: "languages", dc: 12, heroSlotId: null },
          { id: "c2", order: 1, group: "storm", mode: "SCALE", die: 6, traitKey: null, dc: null, heroSlotId: null },
        ],
        outcomes: [
          {
            id: "o1",
            order: 0,
            group: "roll",
            match: { result: "success" },
            effects: [{ variableKey: "evidence", op: "add", value: 1 }],
          },
          {
            id: "o2",
            order: 1,
            group: "roll",
            match: { result: "failure" },
            effects: [{ variableKey: "heat", op: "add", value: -1 }],
          },
          {
            id: "o3",
            order: 2,
            group: "storm",
            match: { min: 1, max: 3 },
            effects: [{ variableKey: "heat", op: "add", value: -2 }],
          },
          { id: "o4", order: 3, group: "storm", match: { min: 4, max: 6 }, effects: [] },
          {
            id: "o5",
            order: 4,
            group: "choice",
            match: null,
            effects: [{ variableKey: "fuel", op: "set", value: "relay" }],
          },
          {
            id: "o6",
            order: 5,
            group: "choice",
            match: null,
            effects: [
              { variableKey: "fuel", op: "set", value: "heating" },
              { variableKey: "trusted", op: "set", value: true },
            ],
          },
        ],
      },
    ],
  };
}
