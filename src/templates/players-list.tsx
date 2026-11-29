import React from "react";
import { graphql, PageProps } from "gatsby";
import { Users } from "lucide-react";
import { Layout } from "../components/layout";
import { Seo } from "../components/seo";
import { PageHeader } from "../components/page-header";
import { PlayerCard } from "../components/player-card";
import { partyPath } from "../lib/entity-types";


export default function PlayersPage({ data }: PageProps<Queries.PlayersListQuery>) {
  const party = data.partyNode?.slug ?? "";
  const pcs = data.players.nodes;
  const current = pcs.filter((p) => p.active !== false);
  const former = pcs.filter((p) => p.active === false);

  return (
    <Layout title="The Party" party={data.partyNode ?? null}>
      <PageHeader
        breadcrumbs={[{ label: "The Party", href: partyPath(party, "players") }]}
        subtitle="Player Characters"
        title="The Party"
        icon={Users}
        description="The adventurers whose story this is."
      />

      <section className="mx-auto flex max-w-7xl flex-col gap-12 px-6 pb-24">
        {pcs.length === 0 ? (
          <p className="text-muted-foreground">No player characters recorded yet.</p>
        ) : (
          <>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {current.map((pc) => (
                <PlayerCard key={pc.slug} pc={pc} />
              ))}
            </div>
            {former.length > 0 && (
              <div className="flex flex-col gap-6">
                <h2 className="font-serif text-2xl text-foreground">Former Companions</h2>
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {former.map((pc) => (
                    <PlayerCard key={pc.slug} pc={pc} />
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </Layout>
  );
}

export function Head() {
  return <Seo title="The Party" />;
}

export const query = graphql`
  query PlayersList($party: String!) {
    partyNode: party(slug: { eq: $party }) {
      slug
      name
    }
    players: allPlayer(filter: { party: { eq: $party } }, sort: { name: ASC }) {
      nodes {
        party
        name
        slug
        entityType
        portraitUrl
        active
        details {
          label
          values
        }
      }
    }
  }
`;
