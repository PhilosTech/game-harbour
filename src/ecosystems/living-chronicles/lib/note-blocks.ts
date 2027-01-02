export type NoteLine = { lead: string | null; text: string };

export type NoteBlock =
  | { kind: "heading"; text: string }
  | { kind: "text"; line: NoteLine }
  | { kind: "list"; isOrdered: boolean; start: number; items: NoteLine[] };

const LIST_ITEM = /^\s*(?:[-*•]|(\d{1,2})[.)])\s+(.+)$/;
const MARKDOWN_HEADING = /^#{1,6}\s+(.+?):?$/;
const MAX_HEADING_LENGTH = 80;
const MAX_LEAD_WORDS = 5;
const MAX_LEAD_LENGTH = 90;

const stripMarks = (text: string) => text.replace(/\*\*(.+?)\*\*/g, "$1").trim();

const splitAt = (text: string, end: number, next: number): NoteLine => ({
  lead: text.slice(0, end).trim(),
  text: text.slice(next).trim(),
});

/** "Name (who it is) - the rest" or "Topic: the rest". */
function parseItem(raw: string): NoteLine {
  const text = stripMarks(raw);
  const match = /^(.+?)(?::\s+|\s+[-–—]\s+)(?=\S)/.exec(text);
  if (!match || match[1].length > MAX_LEAD_LENGTH || /[.!?]\s/.test(match[1])) return { lead: null, text };
  return splitAt(text, match[1].length, match[0].length);
}

/** A paragraph that opens with its topic: "Topic. The rest" or "Topic: the rest". */
function parseParagraph(raw: string): NoteLine {
  const text = stripMarks(raw);
  const match = /^([^.:!?]+)[.:]\s+(?=\S)/.exec(text);
  const isTopic = match && match[1].split(/\s+/).length <= MAX_LEAD_WORDS && !/\s[-–—]\s/.test(match[1]);
  return isTopic ? splitAt(text, match[1].length + 1, match[0].length) : { lead: null, text };
}

/** Splits the host's plain-text notes into headings, paragraphs and lists. */
export function parseNoteBlocks(notes: string): NoteBlock[] {
  const blocks: NoteBlock[] = [];

  for (const rawLine of notes.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;

    const item = LIST_ITEM.exec(line);
    if (item) {
      const isOrdered = item[1] !== undefined;
      const last = blocks.at(-1);
      if (last?.kind === "list" && last.isOrdered === isOrdered) last.items.push(parseItem(item[2]));
      else blocks.push({ kind: "list", isOrdered, start: isOrdered ? Number(item[1]) : 1, items: [parseItem(item[2])] });
      continue;
    }

    const plain = stripMarks(line);
    const heading = MARKDOWN_HEADING.exec(plain)?.[1] ?? (plain.endsWith(":") ? plain.slice(0, -1) : null);
    if (heading && heading.length <= MAX_HEADING_LENGTH) blocks.push({ kind: "heading", text: heading });
    else blocks.push({ kind: "text", line: parseParagraph(line) });
  }

  return blocks;
}
