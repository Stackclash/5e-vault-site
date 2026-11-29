import React from "react";
import { partyPath } from "../lib/entity-types";
import { graphql, PageProps } from "gatsby";
import { Users, User } from "lucide-react";
import { Layout } from "../components/layout";
import { Seo } from "../components/seo";
import { PageHeader } from "../components/page-header";
import { EntityCard } from "../components/entity-card";
import { stripLinks } from "../lib/entity-text";

export default function NpcsPage({ data }: PageProps<Queries.NpcsListQuery>) {
  const party = data.partyNode?.slug ?? "";
  const npcs = data.npcs.nodes;

  return (
    <Layout title="NPCs" party={data.partyNode ?? null}>
      <PageHeader
        breadcrumbs={[{ label: "NPCs", href: partyPath(party, "npcs") }]}
        subtitle="Allies & Contacts"
        title="Non-Player Characters"
        icon={Users}
        description="Everyone the party has met on their travels."
      />

      <section className="mx-auto max-w-7xl px-6 pb-24">
        {npcs.length === 0 ? (
          <p className="text-muted-foreground">No NPCs recorded yet.</p>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {npcs.map((npc) => (
              <EntityCard
                key={npc.slug}
                entity={npc}
                icon={User}
                imageAspect="aspect-[3/4]"
                eyebrow={npc.details.find((d) => d.label === "Occupation")?.values.map(stripLinks).join(", ")}
              />
            ))}
          </div>
        )}
      </section>
    </Layout>
  );
}

export function Head() {
  return <Seo title="NPCs" />;
}

export const query = graphql`
  query NpcsList($party: String!) {
    partyNode: party(slug: { eq: $party }) {
      slug
      name
    }
    npcs: allNpc(filter: { party: { eq: $party } }, sort: { name: ASC }) {
      nodes {
        ...EntityRefFields
        summary
        details {
          label
          values
        }
        image {
          childImageSharp {
            gatsbyImageData(width: 400, aspectRatio: 0.75, placeholder: BLURRED, transformOptions: { cropFocus: NORTH })
          }
        }
      }
    }
  }
`;
