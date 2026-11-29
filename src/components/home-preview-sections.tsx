import React from "react";
import { Link } from "gatsby";
import { MapPin, Users, User, Scroll, Swords, ArrowRight } from "lucide-react";
import { SectionHeader } from "./section-header";
import { EntityCard, type EntityCardData } from "./entity-card";
import { entityLabel, partyPath } from "../lib/entity-types";
import { useParty } from "../lib/party";
import { stripLinks } from "../lib/entity-text";
import { sessionLabel } from "../lib/sessions";

function ViewAllLink({ href, label }: { href: string; label: string }) {
  return (
    <div className="mt-12 flex justify-center">
      <Link to={href} className="group flex items-center gap-2 rounded-lg border border-primary/30 bg-primary/5 px-8 py-4 font-serif text-sm tracking-widest uppercase text-primary transition-colors hover:bg-primary/10">
        {label}
        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
      </Link>
    </div>
  );
}

interface SessionNode {
  name: string;
  slug: string;
  number: number;
  campaignPart?: { name: string } | null;
  summary: string | null;
  date: string | null;
}

interface HomePreviewSectionsProps {
  locations: readonly EntityCardData[];
  npcs: readonly EntityCardData[];
  sessions: readonly SessionNode[];
  quests: readonly EntityCardData[];
}

function SectionDivider() {
  return (
    <div className="mx-auto max-w-7xl px-6">
      <div className="h-px bg-border/30" />
    </div>
  );
}

function EntityPreview({
  subtitle,
  title,
  icon,
  cardIcon,
  items,
  count,
  href,
  showType,
}: {
  subtitle: string;
  title: string;
  icon: React.ComponentProps<typeof SectionHeader>["icon"];
  cardIcon: React.ComponentProps<typeof EntityCard>["icon"];
  items: readonly EntityCardData[];
  count: number;
  href: string;
  showType?: boolean;
}) {
  if (items.length === 0) return null;
  return (
    <section className="py-24">
      <div className="mx-auto max-w-7xl px-6">
        <SectionHeader subtitle={subtitle} title={title} icon={icon} />
        <div className={count === 4 ? "grid gap-6 sm:grid-cols-2 lg:grid-cols-4" : "grid gap-6 md:grid-cols-3"}>
          {items.slice(0, count).map((e) => (
            <EntityCard key={e.slug} entity={e} icon={cardIcon} eyebrow={showType ? entityLabel(e.entityType) : undefined} />
          ))}
        </div>
        <ViewAllLink href={href} label={`View All ${title.replace(/^(Recent|Notable) /, "")}`} />
      </div>
    </section>
  );
}

function SessionsPreview({ data }: { data: readonly SessionNode[] }) {
  const party = useParty()?.slug ?? "";
  if (data.length === 0) return null;
  return (
    <section className="py-24">
      <div className="mx-auto max-w-7xl px-6">
        <SectionHeader subtitle="Adventure Log" title="Recent Sessions" icon={Scroll} />
        <div className="grid gap-6 md:grid-cols-3">
          {data.slice(0, 3).map((session) => (
            <Link key={session.slug} to={partyPath(party, "sessions", session.slug)} className="group flex flex-col rounded-lg border border-border/50 bg-card p-6 transition-colors hover:border-primary/30">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <span className="flex items-center gap-1.5 rounded-sm border border-primary/30 bg-primary/10 px-2 py-0.5 font-serif text-xs tracking-wider uppercase text-primary">
                  {sessionLabel(session)}
                </span>
              </div>
              <h3 className="mb-2 font-serif text-lg font-bold tracking-wide text-foreground">{session.name}</h3>
              {session.date && <p className="mb-3 text-xs text-muted-foreground">{session.date}</p>}
              {session.summary && (
                <p className="line-clamp-3 flex-1 text-sm leading-relaxed text-muted-foreground">{stripLinks(session.summary)}</p>
              )}
            </Link>
          ))}
        </div>
        <ViewAllLink href={partyPath(party, "sessions")} label="View All Sessions" />
      </div>
    </section>
  );
}

export function HomePreviewSections({ locations, npcs, sessions, quests }: HomePreviewSectionsProps) {
  const party = useParty()?.slug ?? "";
  return (
    <>
      <EntityPreview subtitle="Recently Explored" title="Locations" icon={MapPin} cardIcon={MapPin} items={locations} count={3} href={partyPath(party, "locations")} showType />
      <SectionDivider />
      <EntityPreview subtitle="Recently Met" title="Notable NPCs" icon={Users} cardIcon={User} items={npcs} count={4} href={partyPath(party, "npcs")} />
      <SectionDivider />
      <SessionsPreview data={sessions} />
      <SectionDivider />
      <EntityPreview subtitle="Party Objectives" title="Quests" icon={Swords} cardIcon={Swords} items={quests} count={3} href={partyPath(party, "quests")} />
    </>
  );
}
