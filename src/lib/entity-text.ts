// Exported text carries links as markdown `[text](entity:<slug>)`. At node-creation time those
// are rewritten to site paths (`[text](/npcs/<slug>)`); the page side splits that into segments.

export type TextSegment = { text: string; to?: string };

const SITE_LINK = /\[([^\]]+)\]\((\/[^)\s]*)\)/g;
const ENTITY_LINK = /\[([^\]]+)\]\(entity:([a-z0-9-]+)\)/g;

/** Rewrites `entity:` links to site paths; an unknown slug becomes plain text and is reported. */
export function rewriteEntityLinks(
  text: string,
  pathForSlug: (slug: string) => string | null,
  onUnresolved?: (slug: string) => void,
): string {
  return text.replace(ENTITY_LINK, (_m, label: string, slug: string) => {
    const to = pathForSlug(slug);
    if (to) return `[${label}](${to})`;
    onUnresolved?.(slug);
    return label;
  });
}

export function parseLinkedText(text: string): TextSegment[] {
  const segments: TextSegment[] = [];
  let last = 0;
  for (const m of text.matchAll(SITE_LINK)) {
    const start = m.index ?? 0;
    if (start > last) segments.push({ text: text.slice(last, start) });
    segments.push({ text: m[1], to: m[2] });
    last = start + m[0].length;
  }
  if (last < text.length) segments.push({ text: text.slice(last) });
  return segments;
}

/** Plain text with link markup removed, for meta descriptions and clamped previews. */
export function stripLinks(text: string): string {
  return text.replace(SITE_LINK, "$1");
}

export function paragraphs(text: string): string[] {
  return text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
}
