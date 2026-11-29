// Prev/next for session pages: neighbours in the session's own party's play order, never across parties.
export function sessionNav<T extends { party: string; order: number }>(sessions: T[]): Map<T, { prev: T | null; next: T | null }> {
  const byParty = new Map<string, T[]>();
  for (const s of sessions) byParty.set(s.party, [...(byParty.get(s.party) ?? []), s]);
  const nav = new Map<T, { prev: T | null; next: T | null }>();
  for (const list of byParty.values()) {
    list.sort((a, b) => a.order - b.order);
    list.forEach((s, i) => nav.set(s, { prev: list[i - 1] ?? null, next: list[i + 1] ?? null }));
  }
  return nav;
}
