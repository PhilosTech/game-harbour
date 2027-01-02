import { parseNoteBlocks, type NoteLine } from "@/ecosystems/living-chronicles/lib/note-blocks";

function Line({ line }: { line: NoteLine }) {
  return (
    <>
      {line.lead ? <strong className="font-semibold text-foreground">{line.lead}</strong> : null}
      {line.lead ? (/[.:]$/.test(line.lead) ? " " : " - ") : null}
      {line.text}
    </>
  );
}

/** The host's plain-text notes laid out as headings, paragraphs and lists. */
export function HostNotes({ notes }: { notes: string }) {
  return (
    <div className="space-y-3 text-base leading-relaxed text-foreground/80">
      {parseNoteBlocks(notes).map((block, index) => {
        if (block.kind === "heading") {
          return (
            <h3 key={index} className="pt-2 font-semibold text-accent first:pt-0">
              {block.text}
            </h3>
          );
        }
        if (block.kind === "text") {
          return (
            <p key={index}>
              <Line line={block.line} />
            </p>
          );
        }
        const List = block.isOrdered ? "ol" : "ul";
        return (
          <List
            key={index}
            start={block.isOrdered ? block.start : undefined}
            className={`space-y-2 pl-5 marker:text-accent ${block.isOrdered ? "list-decimal" : "list-disc"}`}
          >
            {block.items.map((item, itemIndex) => (
              <li key={itemIndex}>
                <Line line={item} />
              </li>
            ))}
          </List>
        );
      })}
    </div>
  );
}
