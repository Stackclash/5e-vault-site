// The vault exporter's entity `type` values, mapped to GraphQL types and site routes.
// Shared by the Gatsby node code and the page components.

export interface EntityKind {
  typeName: string;
  label: string;
  base: "npcs" | "locations" | "quests" | "lore" | "players";
  isLocation?: boolean;
}

export const ENTITY_KINDS: Record<string, EntityKind> = {
  player: { typeName: "Player", label: "Player Character", base: "players" },
  npc: { typeName: "Npc", label: "NPC", base: "npcs" },
  plane: { typeName: "Plane", label: "Plane", base: "locations", isLocation: true },
  region: { typeName: "Region", label: "Region", base: "locations", isLocation: true },
  settlement: { typeName: "Settlement", label: "Settlement", base: "locations", isLocation: true },
  "place-of-interest": { typeName: "PointOfInterest", label: "Point of Interest", base: "locations", isLocation: true },
  shop: { typeName: "Shop", label: "Shop", base: "locations", isLocation: true },
  quest: { typeName: "Quest", label: "Quest", base: "quests" },
  faction: { typeName: "Faction", label: "Faction", base: "lore" },
  "story-item": { typeName: "Item", label: "Item", base: "lore" },
  "story-deity": { typeName: "Deity", label: "Deity", base: "lore" },
};

/** Root URL segments a party slug may not take: old section URLs redirect from these, and Gatsby owns the rest. */
export const RESERVED_SEGMENTS: readonly string[] = [
  "players", "npcs", "locations", "quests", "lore", "sessions", "404", "dev-404-page", "page-data", "static",
];

/** Broad → specific, for grouping location lists. */
export const LOCATION_TYPE_ORDER = ["plane", "region", "settlement", "place-of-interest", "shop"];
export const LORE_TYPE_ORDER = ["faction", "story-item", "story-deity"];

/** "/alpha/" for a party's home; "/alpha/sessions/x" with segments. Every site URL inside a party comes from here. */
export function partyPath(party: string, ...segments: string[]): string {
  return segments.length ? `/${[party, ...segments].join("/")}` : `/${party}/`;
}

export function entityPath(party: string, entityType: string, slug: string): string | null {
  const kind = ENTITY_KINDS[entityType];
  return kind ? partyPath(party, kind.base, slug) : null;
}

export function entityLabel(entityType: string): string {
  return ENTITY_KINDS[entityType]?.label ?? "Entry";
}

/** "works-at" → "Works at" */
export function relationshipLabel(type: string): string {
  const words = type.replace(/[-_]+/g, " ").trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

// A "member" edge from A to B reads "A is a member of B"; on B's page it is listed under these.
const INBOUND_LABELS: Record<string, string> = {
  member: "Members",
  "works-at": "Workplace of",
  serves: "Served by",
  worships: "Worshipped by",
  location: "Contains",
  home: "Home of",
};

/** Heading for edges pointing at this entity: "father" → "Father of". */
export function inboundRelationshipLabel(type: string): string {
  return INBOUND_LABELS[type] ?? `${relationshipLabel(type)} of`;
}
