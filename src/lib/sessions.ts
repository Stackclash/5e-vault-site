// Session numbers restart per campaign: order by `sessionOrders` (play order), and name a session with its campaign.

/** The entity's most recent appearance as a play-order index, or null when never seen. */
export function latestSession(e: { sessionOrders: readonly number[] }): number | null {
  return e.sessionOrders.length ? Math.max(...e.sessionOrders) : null;
}

export interface SessionLabelRef {
  number: number;
  campaignPart?: { name: string } | null;
}

/** "The Hunt for Vecna, Session 7", or "Session 7" when the session has no campaign. */
export function sessionLabel(s: SessionLabelRef): string {
  return s.campaignPart?.name ? `${s.campaignPart.name}, Session ${s.number}` : `Session ${s.number}`;
}

/** "Sessions 0–34", "Session 35", or null when the campaign has no published session. */
export function sessionRange(first: number | null | undefined, last: number | null | undefined): string | null {
  if (first == null || last == null) return null;
  return first === last ? `Session ${first}` : `Sessions ${first}–${last}`;
}

/** Most recently seen first; never-seen entries last, by name. */
export function byLatestSession<T extends { name: string; sessionOrders: readonly number[] }>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => (latestSession(b) ?? -1) - (latestSession(a) ?? -1) || a.name.localeCompare(b.name));
}
