export function latestSession(e: { sessionNumbers: readonly number[] }): number | null {
  return e.sessionNumbers.length ? Math.max(...e.sessionNumbers) : null;
}

/** Most recently seen first; never-seen entries last, by name. */
export function byLatestSession<T extends { name: string; sessionNumbers: readonly number[] }>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => (latestSession(b) ?? -1) - (latestSession(a) ?? -1) || a.name.localeCompare(b.name));
}
