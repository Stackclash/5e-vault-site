import React from "react";
import { graphql, Link } from "gatsby";
import { BookOpen, Link2, Scroll } from "lucide-react";
import { LinkedProse, LinkedText } from "./linked-text";
import { entityLabel, entityPath, inboundRelationshipLabel, partyPath, relationshipLabel } from "../lib/entity-types";
import { sessionLabel } from "../lib/sessions";

export interface EntityRef {
  party: string;
  name: string;
  slug: string;
  entityType: string;
}

interface Relationship {
  type: string;
  entity: EntityRef | null;
}

interface SessionRef {
  party: string;
  name: string;
  slug: string;
  number: number;
  campaignPart?: { name: string } | null;
}

export interface EntitySectionsData {
  publicBody?: string | null;
  facts: readonly { text: string; session: SessionRef | null }[];
  details: readonly { label: string; values: readonly string[] }[];
  relationships: readonly Relationship[];
  inboundRelationships: readonly Relationship[];
  appearances: readonly SessionRef[];
}

export function Section({ title, icon: Icon, children }: { title: string; icon?: React.ElementType; children: React.ReactNode }) {
  return (
    <div className="mb-12">
      <h2 className="mb-5 flex items-center gap-2 font-serif text-2xl font-bold tracking-wide text-foreground">
        {Icon && <Icon className="h-5 w-5 text-primary/70" />}
        {title}
      </h2>
      {children}
    </div>
  );
}

export function EntityChip({ entity, note }: { entity: EntityRef; note?: string }) {
  const to = entityPath(entity.party, entity.entityType, entity.slug);
  const className =
    "inline-flex items-baseline gap-1.5 rounded-sm border border-border/50 bg-card px-2.5 py-1 text-sm text-foreground transition-colors hover:border-primary/30 hover:text-primary";
  const inner = (
    <>
      {entity.name}
      {note && <span className="text-xs text-muted-foreground">{note}</span>}
    </>
  );
  return to ? <Link to={to} className={className}>{inner}</Link> : <span className={className}>{inner}</span>;
}

export function Details({ details }: { details: EntitySectionsData["details"] }) {
  if (details.length === 0) return null;
  return (
    <div className="rounded-lg border border-border/50 bg-card p-5">
      {details.map((d) => (
        <div key={d.label} className="flex flex-col gap-0.5 border-b border-border/40 py-2 last:border-b-0">
          <span className="text-xs tracking-wider uppercase text-muted-foreground">{d.label}</span>
          <span className="text-foreground">
            {d.values.map((v, i) => (
              <React.Fragment key={i}>
                {i > 0 && ", "}
                <LinkedText text={v} />
              </React.Fragment>
            ))}
          </span>
        </div>
      ))}
    </div>
  );
}

function groupByType(rels: readonly Relationship[]): [string, EntityRef[]][] {
  const groups = new Map<string, EntityRef[]>();
  for (const r of rels) {
    if (!r.entity) continue;
    groups.set(r.type, [...(groups.get(r.type) ?? []), r.entity]);
  }
  return [...groups.entries()];
}

function RelationshipGroups({ rels, inbound }: { rels: readonly Relationship[]; inbound?: boolean }) {
  return (
    <>
      {groupByType(rels).map(([type, entities]) => (
        <div key={`${inbound ? "in" : "out"}-${type}`}>
          <h3 className="mb-2 text-xs tracking-wider uppercase text-muted-foreground">
            {inbound ? inboundRelationshipLabel(type) : relationshipLabel(type)}
          </h3>
          <div className="flex flex-wrap gap-2">
            {entities.map((e) => (
              <EntityChip key={e.slug} entity={e} note={inbound ? entityLabel(e.entityType) : undefined} />
            ))}
          </div>
        </div>
      ))}
    </>
  );
}

/**
 * The sections every exported entity shares: body, learned facts, relationships, sessions.
 * `skipRelationshipTypes` lets a template hide edges it already shows (e.g. a place's parent).
 */
export function EntitySections({
  data,
  skipRelationshipTypes = [],
}: {
  data: EntitySectionsData;
  skipRelationshipTypes?: string[];
}) {
  const out = data.relationships.filter((r) => !skipRelationshipTypes.includes(r.type));
  const inbound = data.inboundRelationships.filter((r) => !skipRelationshipTypes.includes(r.type));

  return (
    <>
      {data.publicBody && (
        <Section title="Overview" icon={BookOpen}>
          <LinkedProse text={data.publicBody} className="max-w-3xl text-lg" />
        </Section>
      )}

      {data.facts.length > 0 && (
        <Section title="What the Party Has Learned" icon={BookOpen}>
          <ul className="flex flex-col gap-3">
            {data.facts.map((f, i) => (
              <li key={i} className="rounded-lg border border-border/50 bg-card p-4">
                <p className="leading-relaxed text-foreground">
                  <LinkedText text={f.text} />
                </p>
                {f.session && (
                  <Link
                    to={partyPath(f.session.party, "sessions", f.session.slug)}
                    className="mt-2 inline-block text-xs tracking-wider uppercase text-muted-foreground hover:text-primary"
                  >
                    Learned in {sessionLabel(f.session)}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </Section>
      )}

      {(out.length > 0 || inbound.length > 0) && (
        <Section title="Connections" icon={Link2}>
          <div className="flex flex-col gap-5">
            <RelationshipGroups rels={out} />
            <RelationshipGroups rels={inbound} inbound />
          </div>
        </Section>
      )}

      {data.appearances.length > 0 && (
        <Section title="Sessions" icon={Scroll}>
          <div className="flex flex-col gap-4">
            {byCampaign(data.appearances).map(({ campaign, sessions }) => (
              <div key={campaign ?? ""}>
                {campaign && (
                  <h3 className="mb-2 text-xs tracking-wider uppercase text-muted-foreground">{campaign}</h3>
                )}
                <div className="flex flex-wrap gap-2">
                  {sessions.map((s) => (
                    <Link
                      key={s.slug}
                      to={partyPath(s.party, "sessions", s.slug)}
                      className="rounded-sm border border-border/50 bg-card px-2.5 py-1 text-sm text-foreground transition-colors hover:border-primary/30 hover:text-primary"
                    >
                      S{s.number}: {s.name}
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Section>
      )}
    </>
  );
}

/** Appearances (already in play order) grouped by campaign; numbers restart per campaign, so each group is headed. */
function byCampaign(sessions: readonly SessionRef[]): { campaign: string | null; sessions: SessionRef[] }[] {
  const groups: { campaign: string | null; sessions: SessionRef[] }[] = [];
  for (const s of sessions) {
    const campaign = s.campaignPart?.name ?? null;
    const last = groups[groups.length - 1];
    if (last && last.campaign === campaign) last.sessions.push(s);
    else groups.push({ campaign, sessions: [s] });
  }
  return groups;
}

export const fragments = graphql`
  fragment EntityRefFields on Entity {
    party
    name
    slug
    entityType
  }

  fragment EntitySectionsFields on Entity {
    publicBody
    details {
      label
      values
    }
    facts {
      text
      session {
        party
        name
        slug
        number
        campaignPart {
          name
        }
      }
    }
    relationships {
      type
      entity {
        ...EntityRefFields
      }
    }
    inboundRelationships {
      type
      entity {
        ...EntityRefFields
      }
    }
    appearances {
      party
      name
      slug
      number
      campaignPart {
        name
      }
    }
  }
`;
