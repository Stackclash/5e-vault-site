import React from "react";
import { graphql, Link, PageProps } from "gatsby";
import { Users } from "lucide-react";
import { Layout } from "../components/layout";
import { Seo } from "../components/seo";
import { PageHeader } from "../components/page-header";
import { partyPath } from "../lib/entity-types";
import { stripLinks } from "../lib/entity-text";

// The site's root: one card per party, each opening that party's section.
export default function PartyPicker({ data }: PageProps<Queries.PartyPickerQuery>) {
  const parties = data.parties.nodes;
  const activeCampaign = (party: string) =>
    data.campaigns.nodes.find((c) => c.party === party && c.status === "active")?.name ?? null;
  // Sessions are sorted newest first, so the first one of each party is its latest.
  const latestSession = (party: string) => data.sessions.nodes.find((s) => s.party === party)?.name ?? null;

  return (
    <Layout title="Campaign Compendium" party={null}>
      <PageHeader
        breadcrumbs={[]}
        subtitle="Campaign Compendium"
        title="Choose Your Party"
        icon={Users}
        description="Each adventuring party has its own record of what it has seen and learned."
      />

      <section className="mx-auto max-w-7xl px-6 pb-24">
        <div className="grid gap-6 md:grid-cols-2">
          {parties.map((p) => {
            const campaign = activeCampaign(p.slug);
            const session = latestSession(p.slug);
            return (
              <Link
                key={p.slug}
                to={partyPath(p.slug)}
                className="group flex flex-col gap-3 rounded-lg border border-border/50 bg-card p-8 transition-colors hover:border-primary/30"
              >
                <h2 className="font-serif text-3xl font-bold tracking-wide text-foreground group-hover:text-primary">{p.name}</h2>
                {p.summary && <p className="leading-relaxed text-muted-foreground">{stripLinks(p.summary)}</p>}
                <dl className="mt-2 flex flex-col gap-1 text-sm">
                  {campaign && (
                    <div className="flex gap-2">
                      <dt className="tracking-wider uppercase text-muted-foreground">Now playing</dt>
                      <dd className="text-foreground">{campaign}</dd>
                    </div>
                  )}
                  {session && (
                    <div className="flex gap-2">
                      <dt className="tracking-wider uppercase text-muted-foreground">Latest session</dt>
                      <dd className="text-foreground">{session}</dd>
                    </div>
                  )}
                </dl>
              </Link>
            );
          })}
        </div>
      </section>
    </Layout>
  );
}

export function Head() {
  return <Seo />;
}

export const query = graphql`
  query PartyPicker {
    parties: allParty(sort: { name: ASC }) {
      nodes {
        slug
        name
        summary
      }
    }
    campaigns: allCampaignPart {
      nodes {
        party
        name
        status
      }
    }
    sessions: allSession(sort: { order: DESC }) {
      nodes {
        party
        name
      }
    }
  }
`;
