import React from "react";
import { partyPath } from "../lib/entity-types";
import { graphql, Link, PageProps } from "gatsby";
import { Scroll } from "lucide-react";
import { Layout } from "../components/layout";
import { Seo } from "../components/seo";
import { PageHeader } from "../components/page-header";
import { stripLinks } from "../lib/entity-text";
import { sessionRange } from "../lib/sessions";

type SessionNode = Queries.SessionsListQuery["sessions"]["nodes"][number];

function SessionCard({ session }: { session: SessionNode }) {
  return (
    <Link
      to={partyPath(session.party, "sessions", session.slug)}
      className="group flex flex-col rounded-lg border border-border/50 bg-card p-6 transition-colors hover:border-primary/30"
    >
      <div className="mb-2 flex flex-wrap items-center gap-3">
        <span className="rounded-sm border border-primary/30 bg-primary/10 px-2 py-0.5 font-serif text-xs tracking-wider uppercase text-primary">
          Session {session.number}
        </span>
        {session.date && <span className="text-xs text-muted-foreground">{session.date}</span>}
      </div>
      <h3 className="mb-2 font-serif text-xl font-bold tracking-wide text-foreground">{session.name}</h3>
      {session.summary && (
        <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">{stripLinks(session.summary)}</p>
      )}
    </Link>
  );
}

export default function SessionsPage({ data }: PageProps<Queries.SessionsListQuery>) {
  const party = data.partyNode?.slug ?? "";
  const sessions = data.sessions.nodes;
  // Newest campaign first, matching the newest-first session order inside each group.
  const campaigns = [...data.campaigns.nodes].sort((a, b) => b.order - a.order);
  const grouped = campaigns.length > 0;

  return (
    <Layout title="Sessions" party={data.partyNode ?? null}>
      <PageHeader
        breadcrumbs={[{ label: "Sessions", href: partyPath(party, "sessions") }]}
        subtitle="Adventure Log"
        title="Session Recaps"
        icon={Scroll}
        description={grouped ? "Every session the party has played, by campaign, most recent first." : "Every session the party has played, most recent first."}
      />

      <section className="mx-auto max-w-4xl px-6 pb-24">
        {sessions.length === 0 ? (
          <p className="text-muted-foreground">No sessions recorded yet.</p>
        ) : !grouped ? (
          <div className="flex flex-col gap-6">
            {sessions.map((session) => (
              <SessionCard key={session.slug} session={session} />
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-16">
            {campaigns.map((campaign) => {
              const inCampaign = sessions.filter((s) => s.campaignSlug === campaign.slug);
              if (inCampaign.length === 0) return null;
              const range = sessionRange(campaign.firstSession, campaign.lastSession);
              return (
                <section key={campaign.slug} id={campaign.slug} className="scroll-mt-24">
                  <header className="mb-6 border-b border-border/40 pb-4">
                    <div className="mb-2 flex flex-wrap items-center gap-3">
                      <h2 className="font-serif text-2xl font-bold tracking-wide text-foreground md:text-3xl">{campaign.name}</h2>
                      {campaign.status && (
                        <span className="rounded-sm border border-border/60 px-2 py-0.5 text-xs tracking-wider uppercase text-muted-foreground">
                          {campaign.status}
                        </span>
                      )}
                    </div>
                    {range && <p className="mb-3 text-xs tracking-wider uppercase text-primary">{range}</p>}
                    {campaign.summary && (
                      <p className="text-sm leading-relaxed text-muted-foreground">{stripLinks(campaign.summary)}</p>
                    )}
                  </header>
                  <div className="flex flex-col gap-6">
                    {inCampaign.map((session) => (
                      <SessionCard key={session.slug} session={session} />
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </section>
    </Layout>
  );
}

export function Head() {
  return <Seo title="Sessions" />;
}

export const query = graphql`
  query SessionsList($party: String!) {
    partyNode: party(slug: { eq: $party }) {
      slug
      name
    }
    sessions: allSession(filter: { party: { eq: $party } }, sort: { order: DESC }) {
      nodes {
        party
        name
        slug
        number
        summary
        campaignSlug
        date(formatString: "MMMM D, YYYY")
      }
    }
    campaigns: allCampaignPart(filter: { party: { eq: $party } }, sort: { order: ASC }) {
      nodes {
        name
        slug
        order
        status
        summary
        firstSession
        lastSession
      }
    }
  }
`;
