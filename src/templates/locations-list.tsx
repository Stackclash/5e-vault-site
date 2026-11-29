import React from "react";
import { graphql, PageProps } from "gatsby";
import { MapPin } from "lucide-react";
import { Layout } from "../components/layout";
import { Seo } from "../components/seo";
import { PageHeader } from "../components/page-header";
import { EntityCard } from "../components/entity-card";
import { entityLabel, LOCATION_TYPE_ORDER, partyPath } from "../lib/entity-types";

export default function LocationsPage({ data }: PageProps<Queries.LocationsListQuery>) {
  const party = data.partyNode?.slug ?? "";
  const locations = data.locations.nodes;

  const groups = LOCATION_TYPE_ORDER.map((type) => ({
    type,
    nodes: locations.filter((loc) => loc.entityType === type),
  })).filter((g) => g.nodes.length > 0);

  return (
    <Layout title="Locations" party={data.partyNode ?? null}>
      <PageHeader
        breadcrumbs={[{ label: "Locations", href: partyPath(party, "locations") }]}
        subtitle="The Known World"
        title="Locations"
        icon={MapPin}
        description="Planes, regions, settlements, and places of interest the party has explored."
      />

      <section className="mx-auto max-w-7xl px-6 pb-24">
        {groups.length === 0 ? (
          <p className="text-muted-foreground">No locations recorded yet.</p>
        ) : (
          groups.map((group) => (
            <div key={group.type} className="mb-16 last:mb-0">
              <h2 className="mb-6 font-serif text-2xl font-bold tracking-wide text-foreground">
                {entityLabel(group.type)}
                <span className="ml-2 text-sm font-normal text-muted-foreground">({group.nodes.length})</span>
              </h2>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {group.nodes.map((loc) => (
                  <EntityCard
                    key={loc.slug}
                    entity={loc}
                    icon={MapPin}
                    imageAspect="aspect-[16/9]"
                    eyebrow={loc.parentLocation ? `In ${loc.parentLocation.name}` : entityLabel(loc.entityType)}
                  />
                ))}
              </div>
            </div>
          ))
        )}
      </section>
    </Layout>
  );
}

export function Head() {
  return <Seo title="Locations" />;
}

export const query = graphql`
  query LocationsList($party: String!) {
    partyNode: party(slug: { eq: $party }) {
      slug
      name
    }
    locations: allLocation(filter: { party: { eq: $party } }, sort: { name: ASC }) {
      nodes {
        ...EntityRefFields
        summary
        parentLocation {
          name
        }
        image {
          childImageSharp {
            gatsbyImageData(width: 480, aspectRatio: 1.777, placeholder: BLURRED)
          }
        }
      }
    }
  }
`;
