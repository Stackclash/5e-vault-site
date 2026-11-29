import React from "react";
import { partyPath } from "../lib/entity-types";
import { graphql, Link, PageProps } from "gatsby";
import { Scroll, MapPin, ArrowLeft, ArrowRight, Calendar, Moon, User, Users, Swords, Package, Skull } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Layout } from "../components/layout";
import { Seo } from "../components/seo";
import { PageHeader } from "../components/page-header";
import { LinkedProse } from "../components/linked-text";
import { EntityChip, type EntityRef } from "../components/entity-sections";
import { stripLinks } from "../lib/entity-text";
import { sessionLabel } from "../lib/sessions";

interface SessionNav {
  slug: string;
  name: string;
  number: number;
  campaign: string | null;
}

interface SessionPageContext {
  id: string;
  prev: SessionNav | null;
  next: SessionNav | null;
}

// Exporter session roles, in display order.
const ROLES: { role: string; label: string; icon: LucideIcon }[] = [
  { role: "present", label: "The Party", icon: Users },
  { role: "visited", label: "Places Visited", icon: MapPin },
  { role: "met", label: "Met", icon: User },
  { role: "encountered", label: "Encountered", icon: Skull },
  { role: "found", label: "Found", icon: Package },
  { role: "touched", label: "Quests", icon: Swords },
];

function formatDate(date: string | null | undefined) {
  if (!date) return null;
  // Dates are calendar days; parse as UTC so the day never shifts with the viewer's timezone.
  return new Date(`${date}T00:00:00Z`).toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

/** "S7: Title"; prefixed with the campaign when prev/next crosses into another campaign. */
function navLabel(s: SessionNav, currentCampaign: string | null | undefined) {
  const label = `S${s.number}: ${s.name}`;
  return s.campaign && s.campaign !== currentCampaign ? `${s.campaign}, ${label}` : label;
}

export default function SessionDetail({ data, pageContext }: PageProps<Queries.SessionDetailQuery, SessionPageContext>) {
  const party = data.partyNode?.slug ?? "";
  const session = data.session;
  if (!session) return null;

  const { prev, next } = pageContext;
  const date = formatDate(session.date);
  const inWorld = session.fcDate
    ? session.fcEnd && session.fcEnd !== session.fcDate
      ? `${session.fcDate} – ${session.fcEnd}`
      : session.fcDate
    : null;
  const groups = ROLES.map((r) => ({
    ...r,
    entities: session.entities.filter((e) => e.role === r.role && e.entity).map((e) => e.entity as EntityRef),
  })).filter((g) => g.entities.length > 0);
  const otherRoles = session.entities.filter((e) => e.entity && !ROLES.some((r) => r.role === e.role));

  return (
    <Layout title="Sessions" party={data.partyNode ?? null}>
      <PageHeader
        breadcrumbs={[{ label: "Sessions", href: partyPath(party, "sessions") }]}
        subtitle={sessionLabel(session)}
        title={session.name}
        icon={Scroll}
      />

      <section className="mx-auto max-w-3xl px-6 pb-24">
        <div className="mb-8 flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
          {date && (
            <span className="flex items-center gap-1.5">
              <Calendar className="h-4 w-4" />
              {date}
            </span>
          )}
          {inWorld && (
            <span className="flex items-center gap-1.5" title="In-world date">
              <Moon className="h-4 w-4" />
              {inWorld}
            </span>
          )}
        </div>

        {session.summary ? (
          <LinkedProse text={session.summary} className="text-lg" />
        ) : (
          <p className="italic text-muted-foreground">No recap has been recorded for this session yet.</p>
        )}
        {session.publicBody && <LinkedProse text={session.publicBody} className="mt-6 text-lg" />}

        {(groups.length > 0 || otherRoles.length > 0) && (
          <div className="mt-12 grid gap-6 border-t border-border/50 pt-8 sm:grid-cols-2">
            {groups.map(({ role, label, icon: Icon, entities }) => (
              <div key={role}>
                <h3 className="mb-3 flex items-center gap-1.5 text-xs tracking-wider uppercase text-muted-foreground">
                  <Icon className="h-3.5 w-3.5" /> {label}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {entities.map((e) => (
                    <EntityChip key={e.slug} entity={e} />
                  ))}
                </div>
              </div>
            ))}
            {otherRoles.length > 0 && (
              <div>
                <h3 className="mb-3 text-xs tracking-wider uppercase text-muted-foreground">Also</h3>
                <div className="flex flex-wrap gap-2">
                  {otherRoles.map((e) => (
                    <EntityChip key={`${e.role}-${e.entity!.slug}`} entity={e.entity as EntityRef} note={e.role} />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        <div className="mt-16 grid gap-4 border-t border-border/50 pt-8 sm:grid-cols-2">
          {prev ? (
            <Link
              to={partyPath(party, "sessions", prev.slug)}
              className="group flex flex-col gap-1 rounded-lg border border-border/50 bg-card p-4 transition-colors hover:border-primary/30"
            >
              <span className="flex items-center gap-1.5 text-xs tracking-wider uppercase text-muted-foreground">
                <ArrowLeft className="h-3.5 w-3.5" /> Previous
              </span>
              <span className="font-serif text-foreground">
                {navLabel(prev, session.campaignPart?.name)}
              </span>
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link
              to={partyPath(party, "sessions", next.slug)}
              className="group flex flex-col gap-1 rounded-lg border border-border/50 bg-card p-4 text-right transition-colors hover:border-primary/30 sm:col-start-2"
            >
              <span className="flex items-center justify-end gap-1.5 text-xs tracking-wider uppercase text-muted-foreground">
                Next <ArrowRight className="h-3.5 w-3.5" />
              </span>
              <span className="font-serif text-foreground">
                {navLabel(next, session.campaignPart?.name)}
              </span>
            </Link>
          )}
        </div>
      </section>
    </Layout>
  );
}

export function Head({ data }: PageProps<Queries.SessionDetailQuery>) {
  const summary = data.session?.summary;
  return (
    <Seo
      title={data.session ? `${data.session.name} (${sessionLabel(data.session)})` : undefined}
      description={summary ? stripLinks(summary).slice(0, 300) : undefined}
    />
  );
}

export const query = graphql`
  query SessionDetail($id: String!, $party: String!) {
    partyNode: party(slug: { eq: $party }) {
      slug
      name
    }
    session(id: { eq: $id }) {
      name
      number
      campaignPart {
        name
      }
      date
      fcDate
      fcEnd
      summary
      publicBody
      entities {
        role
        entity {
          ...EntityRefFields
        }
      }
    }
  }
`;
