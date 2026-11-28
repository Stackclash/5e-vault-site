export function latestSession(e: { sessionNumbers: readonly number[] }): number | null {
  return e.sessionNumbers.length ? Math.max(...e.sessionNumbers) : null;
}

/** "Sessions 0–34", "Session 35", or null when the campaign has no published session. */
export function sessionRange(first: number | null | undefined, last: number | null | undefined): string | null {
  if (first == null || last == null) return null;
  return first === last ? `Session ${first}` : `Sessions ${first}–${last}`;
}

/** Most recently seen first; never-seen entries last, by name. */
export function byLatestSession<T extends { name: string; sessionNumbers: readonly number[] }>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => (latestSession(b) ?? -1) - (latestSession(a) ?? -1) || a.name.localeCompare(b.name));
}
