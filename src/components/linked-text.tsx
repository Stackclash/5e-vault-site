import React from "react";
import { Link } from "gatsby";
import { cn } from "../lib/utils";
import { paragraphs, parseLinkedText } from "../lib/entity-text";

/** Inline exported text; `[label](/path)` segments become site links. */
export function LinkedText({ text }: { text: string }) {
  return (
    <>
      {parseLinkedText(text).map((seg, i) =>
        seg.to ? (
          <Link key={i} to={seg.to} className="text-primary underline-offset-4 hover:underline">
            {seg.text}
          </Link>
        ) : (
          <React.Fragment key={i}>{seg.text}</React.Fragment>
        ),
      )}
    </>
  );
}

/** Block exported text: blank lines separate paragraphs, single newlines are kept. */
export function LinkedProse({ text, className }: { text?: string | null; className?: string }) {
  if (!text) return null;
  return (
    <div className={cn("flex flex-col gap-4 leading-relaxed text-muted-foreground", className)}>
      {paragraphs(text).map((p, i) => (
        <p key={i} className="whitespace-pre-line">
          <LinkedText text={p} />
        </p>
      ))}
    </div>
  );
}
