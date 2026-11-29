import React from "react";
import { partyPath } from "../lib/entity-types";
import { graphql, PageProps } from "gatsby";
import { User } from "lucide-react";
import { Layout } from "../components/layout";
import { Seo } from "../components/seo";
import { PageHeader } from "../components/page-header";
import { EntityImage } from "../components/entity-image";
import { Details, EntitySections, type EntitySectionsData } from "../components/entity-sections";
import { stripLinks } from "../lib/entity-text";

export default function NpcDetail({ data }: PageProps<Queries.NpcDetailQuery>) {
  const party = data.partyNode?.slug ?? "";
  const npc = data.npc;
  if (!npc) return null;

  const occupation = npc.details.find((d) => d.label === "Occupation")?.values.map(stripLinks).join(", ");

  return (
    <Layout title="NPCs" party={data.partyNode ?? null}>
      <PageHeader
        breadcrumbs={[{ label: "NPCs", href: partyPath(party, "npcs") }]}
        subtitle={occupation || "Non-Player Character"}
        title={npc.name}
        icon={User}
        description={npc.summary ?? undefined}
      />

      <section className="mx-auto max-w-7xl px-6 pb-24">
        <div className="grid gap-10 md:grid-cols-[minmax(0,320px)_1fr]">
          <div className="flex flex-col gap-6">
            <div className="aspect-[3/4] overflow-hidden rounded-lg border border-border/50">
              <EntityImage image={npc.image} alt={npc.name} icon={User} />
            </div>
            {npc.pronounced && (
              <div className="rounded-lg border border-primary/30 bg-primary/10 px-4 py-3 text-center">
                <p className="text-xs tracking-widest uppercase text-primary/80">Pronounced</p>
                <p className="font-serif text-lg text-primary">{npc.pronounced}</p>
              </div>
            )}
            <Details details={npc.details} />
          </div>

          <div>
            <EntitySections data={npc as unknown as EntitySectionsData} />
          </div>
        </div>
      </section>
    </Layout>
  );
}

export function Head({ data }: PageProps<Queries.NpcDetailQuery>) {
  return <Seo title={data.npc?.name} description={data.npc?.summary ? stripLinks(data.npc.summary) : undefined} />;
}

export const query = graphql`
  query NpcDetail($id: String!, $party: String!) {
    partyNode: party(slug: { eq: $party }) {
      slug
      name
    }
    npc(id: { eq: $id }) {
      name
      summary
      pronounced
      ...EntitySectionsFields
      image {
        childImageSharp {
          gatsbyImageData(width: 640, aspectRatio: 0.75, placeholder: BLURRED, transformOptions: { cropFocus: NORTH })
        }
      }
    }
  }
`;
