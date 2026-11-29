import React from "react";
import { graphql, PageProps } from "gatsby";
import { BookMarked, Gem, Shield, Sparkles, Swords } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Layout } from "../components/layout";
import { Seo } from "../components/seo";
import { PageHeader } from "../components/page-header";
import { EntityImage } from "../components/entity-image";
import { Details, EntitySections, type EntitySectionsData } from "../components/entity-sections";
import { ENTITY_KINDS, entityLabel, partyPath } from "../lib/entity-types";
import { stripLinks } from "../lib/entity-text";

const ICONS: Record<string, LucideIcon> = {
  quest: Swords,
  faction: Shield,
  "story-item": Gem,
  "story-deity": Sparkles,
};

// Quests and lore entries (factions, items, deities): the shared entity layout.
export default function EntityDetail({ data }: PageProps<Queries.EntityDetailQuery>) {
  const party = data.partyNode?.slug ?? "";
  const entity = data.entity;
  if (!entity) return null;

  const isQuest = ENTITY_KINDS[entity.entityType]?.base === "quests";
  const section = isQuest ? { label: "Quests", href: partyPath(party, "quests") } : { label: "Lore", href: partyPath(party, "lore") };
  const Icon = ICONS[entity.entityType] ?? BookMarked;

  return (
    <Layout title={section.label} party={data.partyNode ?? null}>
      <PageHeader
        breadcrumbs={[section]}
        subtitle={entityLabel(entity.entityType)}
        title={entity.name}
        icon={Icon}
        description={entity.summary ?? undefined}
      />

      <section className="mx-auto max-w-7xl px-6 pb-24">
        <div className="grid gap-10 md:grid-cols-[1fr_minmax(0,320px)]">
          <div>
            <EntitySections data={entity as unknown as EntitySectionsData} />
          </div>
          <div className="order-first flex h-fit flex-col gap-6 md:order-last">
            {entity.image && (
              <div className="aspect-square overflow-hidden rounded-lg border border-border/50">
                <EntityImage image={entity.image} alt={entity.name} icon={Icon} />
              </div>
            )}
            {entity.pronounced && (
              <div className="rounded-lg border border-primary/30 bg-primary/10 px-4 py-3 text-center">
                <p className="text-xs tracking-widest uppercase text-primary/80">Pronounced</p>
                <p className="font-serif text-lg text-primary">{entity.pronounced}</p>
              </div>
            )}
            <Details details={entity.details} />
          </div>
        </div>
      </section>
    </Layout>
  );
}

export function Head({ data }: PageProps<Queries.EntityDetailQuery>) {
  const summary = data.entity?.summary;
  return <Seo title={data.entity?.name} description={summary ? stripLinks(summary) : undefined} />;
}

export const query = graphql`
  query EntityDetail($id: String!, $party: String!) {
    partyNode: party(slug: { eq: $party }) {
      slug
      name
    }
    entity(id: { eq: $id }) {
      name
      entityType
      summary
      pronounced
      ...EntitySectionsFields
      image {
        childImageSharp {
          gatsbyImageData(width: 640, aspectRatio: 1, placeholder: BLURRED)
        }
      }
    }
  }
`;
