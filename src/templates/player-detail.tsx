import React from "react";
import { partyPath } from "../lib/entity-types";
import { graphql, PageProps } from "gatsby";
import { ExternalLink, UserRound } from "lucide-react";
import { Layout } from "../components/layout";
import { Seo } from "../components/seo";
import { PageHeader } from "../components/page-header";
import { PlayerPortrait } from "../components/player-portrait";
import { Details, EntitySections, type EntitySectionsData } from "../components/entity-sections";
import { stripLinks } from "../lib/entity-text";

export default function PlayerDetail({ data }: PageProps<Queries.PlayerDetailQuery>) {
  const party = data.partyNode?.slug ?? "";
  const pc = data.player;
  if (!pc) return null;

  const classLine = pc.details.find((d) => d.label === "Class" || d.label === "Classes")?.values.join(" / ");
  const race = pc.details.find((d) => d.label === "Race")?.values[0];

  return (
    <Layout title="The Party" party={data.partyNode ?? null}>
      <PageHeader
        breadcrumbs={[{ label: "The Party", href: partyPath(party, "players") }]}
        subtitle={[race, classLine].filter(Boolean).join(" · ") || "Player Character"}
        title={pc.name}
        icon={UserRound}
        description={pc.summary ?? undefined}
      />

      <section className="mx-auto max-w-7xl px-6 pb-24">
        <div className="grid gap-10 md:grid-cols-[minmax(0,320px)_1fr]">
          <div className="flex flex-col gap-6">
            <div className="aspect-square overflow-hidden rounded-lg border border-border/50">
              <PlayerPortrait url={pc.portraitUrl} name={pc.name} />
            </div>
            {pc.active === false && (
              <p className="rounded-lg border border-border/50 bg-muted px-4 py-3 text-center text-sm text-muted-foreground">
                No longer travelling with the party
              </p>
            )}
            {pc.sheetUrl && (
              <a
                href={pc.sheetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 rounded-lg border border-primary/30 bg-primary/10 px-4 py-3 text-primary transition-colors hover:bg-primary/20"
              >
                Character sheet on D&amp;D Beyond <ExternalLink className="h-4 w-4" />
              </a>
            )}
            <Details details={pc.details} />
          </div>

          <div>
            <EntitySections data={pc as unknown as EntitySectionsData} />
          </div>
        </div>
      </section>
    </Layout>
  );
}

export function Head({ data }: PageProps<Queries.PlayerDetailQuery>) {
  return <Seo title={data.player?.name} description={data.player?.summary ? stripLinks(data.player.summary) : undefined} />;
}

export const query = graphql`
  query PlayerDetail($id: String!, $party: String!) {
    partyNode: party(slug: { eq: $party }) {
      slug
      name
    }
    player(id: { eq: $id }) {
      name
      summary
      portraitUrl
      sheetUrl
      active
      ...EntitySectionsFields
    }
  }
`;
