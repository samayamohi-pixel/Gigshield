import type { ReactNode } from "react";

function renderInlineBold(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-foreground">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function splitIntoBlocks(raw: string): { kind: "bullet" | "paragraph"; text: string }[] {
  // Normalize inline bullets smashed onto one line (e.g. "...₹103. - **Best hourly rate**: ...")
  const normalized = raw
    .replace(/\r\n/g, "\n")
    .replace(/\s+(?=-\s+\*\*)/g, "\n")
    .replace(/\s+(?=•\s+)/g, "\n")
    .replace(/\s+(?=\*\s+\*\*)/g, "\n");

  const lines = normalized
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  return lines.map((line) => {
    if (/^([-*•]|\d+\.)\s+/.test(line)) {
      return { kind: "bullet", text: line.replace(/^([-*•]|\d+\.)\s+/, "") };
    }
    return { kind: "paragraph", text: line };
  });
}

export function RichText({
  text,
  compact = false,
}: {
  text: string;
  compact?: boolean;
}) {
  const blocks = splitIntoBlocks(text || "");
  const bullets = blocks.filter((b) => b.kind === "bullet");

  // Clean card-style list when AI returns structured bullets
  if (bullets.length >= 2 && bullets.length === blocks.length) {
    return (
      <ul className={compact ? "space-y-2" : "space-y-2.5"}>
        {bullets.map((b, i) => (
          <li
            key={i}
            className="flex items-start gap-2.5 rounded-xl bg-background/70 px-3.5 py-2.5 text-sm leading-relaxed text-foreground/90 ring-1 ring-border/60"
          >
            <span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" />
            <span>{renderInlineBold(b.text)}</span>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className={compact ? "space-y-1.5 text-sm leading-relaxed" : "space-y-2 text-sm leading-relaxed sm:text-[15px]"}>
      {blocks.map((b, i) =>
        b.kind === "bullet" ? (
          <div key={i} className="flex items-start gap-2">
            <span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" />
            <span>{renderInlineBold(b.text)}</span>
          </div>
        ) : (
          <p key={i}>{renderInlineBold(b.text)}</p>
        ),
      )}
    </div>
  );
}
