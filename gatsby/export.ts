// Pure mapping from the vault exporter's JSON contract to Gatsby node data.
// Contract: data/<site_slug>/{entities,sessions,meta}.json + images/, written by the vault's export.js.
import { ENTITY_KINDS, RESERVED_SEGMENTS, entityPath } from "../src/lib/entity-types";
import { rewriteEntityLinks } from "../src/lib/entity-text";

export interface ExportEntity {
  slug: string;
  name: string;
  type: string;
  pronounced: string;
  summary: string;
  publicBody: string;
  /** `session` is the slug of the session where the party learned the fact. */
  facts: { text: string; session: string | null }[];
  relationships: { type: string; target: string }[];
  /** Slugs of the published sessions the entity appears in, in play order. */
  sessions: string[];
  images: string[];
  fields: Record<string, unknown>;
}

// Session numbers restart per campaign (vault 2026-11-29), so a number alone is not unique; the slug is
// (<campaign site_slug>-s<n>-<title>). sessions.json is in play order.
export interface ExportSession {
  number: number;
  slug: string;
  /** site_slug of the session's campaign; absent in exports before the campaign split. */
  campaign?: string;
  title: string;
  date: string;
  fcDate: string;
  fcEnd: string;
  summary: string;
  publicBody: string;
  entities: { role: string; target: string }[];
}

export interface ExportCampaign {
  name: string;
  slug: string;
  summary: string;
  status: string;
  levelRange: string;
  firstSession: number | null;
  lastSession: number | null;
}

export interface ExportMeta {
  campaign: string;
  slug: string;
  party: string;
  /** The party's site_slug: names data/<dir>/ and the site section /<partySlug>/. Null in older exports. */
  partySlug?: string | null;
  /** The party's player-safe summary; may be empty. */
  partySummary?: string;
  summary: string;
  /** Slug of the party's most recent published session. */
  latestSession: string | null;
  exportedAt: string;
  /** The party's campaigns, in play order of first session; absent in exports before the campaign split. */
  campaigns?: ExportCampaign[];
}

export type PathForSlug = (slug: string) => string | null;

/** Routes for one party's export: a slug from any other export is unknown here. */
export function routeMap(entities: ExportEntity[], party: string): PathForSlug {
  const paths = new Map(entities.map((e) => [e.slug, entityPath(party, e.type, e.slug)]));
  return (slug) => paths.get(slug) ?? null;
}

const orNull = (s: string | null | undefined) => (s && s.trim() ? s.trim() : null);

function toValues(value: unknown, link: (s: string) => string): string[] {
  if (Array.isArray(value)) return value.flatMap((v) => toValues(v, link));
  if (value == null || value === "") return [];
  if (typeof value === "object") return [JSON.stringify(value)];
  return [link(String(value))];
}

/** "occupation" → "Occupation", "fcDate" → "Fc date" */
function detailLabel(key: string): string {
  const words = key.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[-_]+/g, " ").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

// A PC's exported sheet fields (vault DM decision 2026-11-29) are nested objects, so they get their own
// labelled details instead of the generic one-detail-per-field mapping.
const dropSource = (s: string) => s.replace(/\s*\([A-Z0-9]+\)$/, "").trim();
const record = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const text = (v: unknown) => (v == null ? "" : String(v).trim());

function classLine(c: Record<string, unknown>): string {
  const name = dropSource(text(c.name));
  const sub = dropSource(text(c.subclass));
  const subName = sub.startsWith(name + " ") ? sub.slice(name.length + 1) : sub;
  return [name, text(c.level)].filter(Boolean).join(" ") + (subName && subName !== name ? ` (${subName})` : "");
}

export function playerData(fields: Record<string, unknown>, link: (s: string) => string) {
  const details: { label: string; values: string[] }[] = [];
  const add = (label: string, values: unknown[]) => {
    const vs = values.map(text).filter(Boolean).map(link);
    if (vs.length) details.push({ label, values: vs });
  };
  const classes = Array.isArray(fields.classes) ? fields.classes.map((c) => classLine(record(c))) : [];
  add(classes.length > 1 ? "Classes" : "Class", classes);
  add("Level", [fields.level]);
  add("Race", [fields.race]);
  add("Alignment", [fields.alignment]);
  add("Armor class", [fields.ac]);
  add("Hit points", [fields.hp]);
  add("Speed", [fields.speed == null ? "" : `${text(fields.speed)} ft.`]);
  const passives = Object.entries(record(fields.passives)).map(([k, v]) => `${detailLabel(k)} ${text(v)}`);
  add("Passive scores", passives);
  for (const [k, v] of Object.entries(record(fields.description))) add(detailLabel(k), [v]);
  for (const [k, v] of Object.entries(record(fields.proficiencies))) add(detailLabel(k), Array.isArray(v) ? v : [v]);
  return {
    details,
    portraitUrl: /^https:\/\//.test(text(fields.image)) ? text(fields.image) : null,
    sheetUrl: /^https:\/\//.test(text(fields.url)) ? text(fields.url) : null,
    active: typeof fields.active === "boolean" ? fields.active : null,
  };
}

/** Session slug → its index in sessions.json (play order). */
export type SessionOrder = Map<string, number>;

export function sessionOrder(sessions: ExportSession[]): SessionOrder {
  return new Map(sessions.map((s, i) => [s.slug, i]));
}

export function entityNodeData(
  e: ExportEntity,
  pathForSlug: PathForSlug,
  imageDir: string,
  onUnresolved?: (slug: string) => void,
  order: SessionOrder = new Map(),
) {
  const kind = ENTITY_KINDS[e.type];
  if (!kind) return null;
  const link = (s: string) => rewriteEntityLinks(s, pathForSlug, onUnresolved);
  const player = e.type === "player" ? playerData(e.fields ?? {}, link) : null;
  return {
    typeName: kind.typeName,
    data: {
      ...(player && { portraitUrl: player.portraitUrl, sheetUrl: player.sheetUrl, active: player.active }),
      slug: e.slug,
      name: e.name,
      entityType: e.type,
      pronounced: orNull(e.pronounced),
      summary: orNull(link(e.summary ?? "")),
      publicBody: orNull(link(e.publicBody ?? "")),
      facts: (e.facts ?? []).map((f) => ({ text: link(f.text), sessionSlug: f.session ?? null })),
      relationshipRefs: (e.relationships ?? []).map((r) => ({ type: r.type, target: r.target })),
      sessionSlugs: e.sessions ?? [],
      sessionOrders: (e.sessions ?? []).map((s) => order.get(s)).filter((n): n is number => n != null),
      imagePaths: (e.images ?? []).map((p) => `${imageDir}/${p}`),
      details:
        player?.details ??
        Object.entries(e.fields ?? {})
          .map(([key, value]) => ({ label: detailLabel(key), values: toValues(value, link) }))
          .filter((d) => d.values.length > 0),
    },
  };
}

/** `order` is the session's index in sessions.json: play order across campaigns. */
export function sessionNodeData(s: ExportSession, pathForSlug: PathForSlug, onUnresolved?: (slug: string) => void, order = 0) {
  const link = (t: string) => rewriteEntityLinks(t, pathForSlug, onUnresolved);
  return {
    number: s.number,
    order,
    slug: s.slug,
    campaignSlug: orNull(s.campaign),
    name: s.title,
    date: orNull(s.date),
    fcDate: orNull(s.fcDate),
    fcEnd: orNull(s.fcEnd),
    summary: orNull(link(s.summary ?? "")),
    publicBody: orNull(link(s.publicBody ?? "")),
    entityRefs: (s.entities ?? []).map((r) => ({ role: r.role, target: r.target })),
  };
}

/** The build refuses an export whose party slug does not name its data/ folder (null when it does). */
export function partySlugError(meta: Pick<ExportMeta, "partySlug">, folder: string): string | null {
  if (meta.partySlug !== folder) return `data/${folder}: meta.partySlug "${meta.partySlug ?? null}" must equal the folder name`;
  // A reserved slug would collide with the old-URL redirects in vercel.json or Gatsby's own root paths.
  return RESERVED_SEGMENTS.includes(folder) ? `data/${folder}: party slug "${folder}" is a reserved root segment` : null;
}

/** One Party node per export. The summary falls back to the home campaign's when the party has none. */
export function partyNodeData(m: ExportMeta) {
  return {
    slug: m.partySlug ?? m.slug,
    name: m.party,
    summary: orNull(m.partySummary) ?? orNull(m.summary),
    homeCampaign: m.campaign,
    latestSession: m.latestSession ?? null,
    exportedAt: m.exportedAt ?? null,
  };
}

/** One CampaignPart node per meta.campaigns entry; `order` keeps the export's first-session order. */
export function campaignPartNodeData(c: ExportCampaign, order: number) {
  return {
    name: c.name,
    slug: c.slug,
    order,
    summary: orNull(c.summary),
    status: orNull(c.status),
    levelRange: orNull(c.levelRange),
    firstSession: c.firstSession ?? null,
    lastSession: c.lastSession ?? null,
  };
}
