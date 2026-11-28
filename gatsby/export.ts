// Pure mapping from the vault exporter's JSON contract to Gatsby node data.
// Contract: data/<site_slug>/{entities,sessions,meta}.json + images/, written by the vault's export.js.
import { ENTITY_KINDS, entityPath } from "../src/lib/entity-types";
import { rewriteEntityLinks } from "../src/lib/entity-text";

export interface ExportEntity {
  slug: string;
  name: string;
  type: string;
  pronounced: string;
  summary: string;
  publicBody: string;
  facts: { text: string; session: number | null }[];
  relationships: { type: string; target: string }[];
  sessions: number[];
  images: string[];
  fields: Record<string, unknown>;
}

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
  summary: string;
  latestSession: number;
  exportedAt: string;
  /** The party's campaigns, in order of first session; absent in exports before the campaign split. */
  campaigns?: ExportCampaign[];
}

export type PathForSlug = (slug: string) => string | null;

export function routeMap(entities: ExportEntity[]): PathForSlug {
  const paths = new Map(entities.map((e) => [e.slug, entityPath(e.type, e.slug)]));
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

export function entityNodeData(
  e: ExportEntity,
  pathForSlug: PathForSlug,
  imageDir: string,
  onUnresolved?: (slug: string) => void,
) {
  const kind = ENTITY_KINDS[e.type];
  if (!kind) return null;
  const link = (s: string) => rewriteEntityLinks(s, pathForSlug, onUnresolved);
  return {
    typeName: kind.typeName,
    data: {
      slug: e.slug,
      name: e.name,
      entityType: e.type,
      pronounced: orNull(e.pronounced),
      summary: orNull(link(e.summary ?? "")),
      publicBody: orNull(link(e.publicBody ?? "")),
      facts: (e.facts ?? []).map((f) => ({ text: link(f.text), sessionNumber: f.session ?? null })),
      relationshipRefs: (e.relationships ?? []).map((r) => ({ type: r.type, target: r.target })),
      sessionNumbers: e.sessions ?? [],
      imagePaths: (e.images ?? []).map((p) => `${imageDir}/${p}`),
      details: Object.entries(e.fields ?? {})
        .map(([key, value]) => ({ label: detailLabel(key), values: toValues(value, link) }))
        .filter((d) => d.values.length > 0),
    },
  };
}

export function sessionNodeData(s: ExportSession, pathForSlug: PathForSlug, onUnresolved?: (slug: string) => void) {
  const link = (t: string) => rewriteEntityLinks(t, pathForSlug, onUnresolved);
  return {
    number: s.number,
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

export function campaignNodeData(m: ExportMeta) {
  return {
    name: m.campaign,
    slug: m.slug,
    party: orNull(m.party),
    summary: orNull(m.summary),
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
