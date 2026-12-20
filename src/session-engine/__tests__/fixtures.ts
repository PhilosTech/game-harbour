import type { PersistedRoomEvent, PlayerSnapshot, RoomEventPayload } from "../room-events";
import type { RoomGameData } from "../room-game";
import { buildRoomState } from "../room-state";

export const game: RoomGameData = {
  level: null,
  variables: [
    {
      key: "heat",
      order: 0,
      labelRu: "Тепло",
      labelEn: "Heat",
      kind: "COUNTER",
      minValue: 0,
      maxValue: 6,
      initialValue: 6,
      options: null,
      visibleToPlayers: true,
    },
    {
      key: "evidence",
      order: 1,
      labelRu: "Доказательства",
      labelEn: "Evidence",
      kind: "COUNTER",
      minValue: 0,
      maxValue: 3,
      initialValue: 0,
      options: null,
      visibleToPlayers: false,
    },
  ],
  endings: [
    {
      key: "exposed",
      order: 0,
      isFallback: false,
      conditions: [{ variableKey: "evidence", op: "gte", value: 2 }],
      titleRu: "Разоблачение",
      titleEn: "Exposed",
      leaningRu: null,
      leaningEn: null,
      epilogueRu: "Эпилог А",
      epilogueEn: "Epilogue A",
    },
    {
      key: "lost",
      order: 1,
      isFallback: true,
      conditions: [],
      titleRu: "Потеря",
      titleEn: "Lost",
      leaningRu: null,
      leaningEn: null,
      epilogueRu: "Эпилог Б",
      epilogueEn: "Epilogue B",
    },
  ],
  scenes: [
    {
      sceneKey: "terminal",
      order: 1,
      checks: [
        {
          id: "check-tech",
          order: 0,
          group: "roll",
          mode: "SKILL",
          die: 20,
          traitKey: "tech",
          dc: 12,
          heroSlotId: null,
        },
      ],
      outcomes: [
        {
          id: "out-success",
          order: 0,
          group: "roll",
          match: { result: "success" },
          effects: [{ variableKey: "evidence", op: "add", value: 1 }],
          labelRu: "Успех",
          labelEn: "Success",
          textRu: null,
          textEn: null,
        },
        {
          id: "out-failure",
          order: 1,
          group: "roll",
          match: { result: "failure" },
          effects: [{ variableKey: "heat", op: "add", value: 2 }],
          labelRu: "Провал",
          labelEn: "Failure",
          textRu: null,
          textEn: null,
        },
      ],
    },
  ],
  traits: [{ id: "trait-tech", key: "tech", labelRu: "Техника", labelEn: "Tech" }],
  heroSlots: [{ id: "slot-engineer", key: "engineer" }],
};

function character(heroSlotId: string, techValue: number): PlayerSnapshot["character"] {
  return {
    heroSlotId,
    heroLabelRu: "",
    heroLabelEn: "",
    strengthTraitRu: "",
    strengthTraitEn: "",
    strengthValue: 5,
    weaknessTraitRu: "",
    weaknessTraitEn: "",
    weaknessValue: 3,
    rolledTraits: [{ traitId: "trait-tech", labelRu: "Техника", labelEn: "Tech", value: techValue }],
    isReady: true,
  };
}

export const players: PlayerSnapshot[] = [
  { id: "p1", displayName: "Anna", character: character("slot-engineer", 3) },
  { id: "p2", displayName: "Boris", character: character("slot-doctor", 1) },
];

export function persisted(payloads: RoomEventPayload[], startAt = 0): PersistedRoomEvent[] {
  return payloads.map((payload, index) => ({
    ...payload,
    id: `e${startAt + index + 1}`,
    createdAt: new Date(Date.UTC(2026, 0, 1, 0, 0, startAt + index)).toISOString(),
  }));
}

export const sceneStarted: RoomEventPayload = {
  type: "scene_started",
  sceneKey: "terminal",
  sceneOrder: 1,
  text: "Scene text",
};

export function build(events: PersistedRoomEvent[]) {
  return buildRoomState("s1", "ROOM", "ACTIVE", players, events, "", "", game);
}
