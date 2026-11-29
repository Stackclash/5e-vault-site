import React from "react";
import { graphql, Link, PageProps } from "gatsby";
import { Users } from "lucide-react";
import { Layout } from "../components/layout";
import { Seo } from "../components/seo";
import { PageHeader } from "../components/page-header";
import { PlayerPortrait } from "../components/player-portrait";
import { entityPath } from "../lib/entity-types";

type Pc = Queries.PlayersListQuery["players"]["nodes"][number];

function PlayerCard({ pc }: { pc: Pc }) {
  const classLine = pc.details.find((d) => d.label === "Class" || d.label === "Classes")?.values.join(" / ");
  const race = pc.details.find((d) => d.label === "Race")?.values[0];
  return (
    <Link
      to={entityPath(pc.entityType, pc.slug) ?? "/"}
      className="group flex flex-col overflow-hidden rounded-lg border border-border/50 bg-card transition-colors hover:border-primary/30"
    >
      <div className="aspect-square overflow-hidden">
        <PlayerPortrait url={pc.portraitUrl} name={pc.name} className="transition-transform duration-500 group-hover:scale-105" />
      </div>
      <div className="flex flex-col gap-1 p-5">
        <h3 className="font-serif text-xl text-foreground group-hover:text-primary">{pc.name}</h3>
        {(race || classLine) && <p className="text-sm text-muted-foreground">{[race, classLine].filter(Boolean).join(" · ")}</p>}
      </div>
    </Link>
  );
}

export default function PlayersPage({ data }: PageProps<Queries.PlayersListQuery>) {
  const pcs = data.players.nodes;
  const current = pcs.filter((p) => p.active !== false);
  const former = pcs.filter((p) => p.active === false);

  return (
    <Layout title="The Party">
      <PageHeader
        breadcrumbs={[{ label: "The Party", href: "/players" }]}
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
  query PlayersList {
    players: allPlayer(sort: { name: ASC }) {
      nodes {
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
