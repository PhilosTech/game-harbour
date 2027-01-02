import { describe, expect, it } from "vitest";
import { parseNoteBlocks } from "../note-blocks";

describe("parseNoteBlocks", () => {
  it("reads headings, bullet lists and numbered lists", () => {
    expect(parseNoteBlocks("NPC:\n- Anna (captain) — calm. Hides a map.\n- Just a note\n\nEndings:\n1. Everyone is safe\n2. Nobody is")).toEqual([
      { kind: "heading", text: "NPC" },
      {
        kind: "list",
        isOrdered: false,
        start: 1,
        items: [
          { lead: "Anna (captain)", text: "calm. Hides a map." },
          { lead: null, text: "Just a note" },
        ],
      },
      { kind: "heading", text: "Endings" },
      {
        kind: "list",
        isOrdered: true,
        start: 1,
        items: [
          { lead: null, text: "Everyone is safe" },
          { lead: null, text: "Nobody is" },
        ],
      },
    ]);
  });

  it("picks out the topic a paragraph opens with, and only a topic", () => {
    expect(parseNoteBlocks("The truth. He did it.\n\nFinds: a torch.\n\nAll players - one team. No traitors.")).toEqual([
      { kind: "text", line: { lead: "The truth.", text: "He did it." } },
      { kind: "text", line: { lead: "Finds:", text: "a torch." } },
      { kind: "text", line: { lead: null, text: "All players - one team. No traitors." } },
    ]);
  });

  it("does not take a sentence inside an item for its lead", () => {
    expect(parseNoteBlocks("- He left. Then came back - alone")).toEqual([
      { kind: "list", isOrdered: false, start: 1, items: [{ lead: null, text: "He left. Then came back - alone" }] },
    ]);
  });

  it("drops markdown marks and keeps every word of a plain text", () => {
    expect(parseNoteBlocks("## Secrets\n**Bold** words stay")).toEqual([
      { kind: "heading", text: "Secrets" },
      { kind: "text", line: { lead: null, text: "Bold words stay" } },
    ]);
    expect(parseNoteBlocks(" \n ")).toEqual([]);
  });
});
