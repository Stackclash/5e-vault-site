// Every lookup in the resolvers goes through these, keyed by (party, slug): a slug is unique only within
// one party's export, and nothing may resolve into another party.

export function indexByParty<T extends { party: string; slug: string }>(nodes: Iterable<T>): (party: string, slug: string) => T | undefined {
  const index = new Map<string, T>();
  for (const n of nodes) index.set(`${n.party}\u0000${n.slug}`, n);
  return (party, slug) => index.get(`${party}\u0000${slug}`);
}

export function inParty<T extends { party: string }>(nodes: Iterable<T>, party: string): T[] {
  return Array.from(nodes).filter((n) => n.party === party);
}
