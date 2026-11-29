import React from "react";
import { graphql, Link, PageProps } from "gatsby";
import { MapPin, Landmark } from "lucide-react";
import { Layout } from "../components/layout";
import { Seo } from "../components/seo";
import { PageHeader } from "../components/page-header";
import { EntityImage } from "../components/entity-image";
import { Details, EntitySections, Section, type EntitySectionsData } from "../components/entity-sections";
import { entityLabel, partyPath } from "../lib/entity-types";
import { stripLinks } from "../lib/entity-text";

export default function LocationDetail({ data }: PageProps<Queries.LocationDetailQuery>) {
  const party = data.partyNode?.slug ?? "";
  const location = data.location;
  if (!location) return null;

  const children = location.childrenLocations;
  const parent = location.parentLocation;
  const breadcrumbs = [{ label: "Locations", href: partyPath(party, "locations") }];
  if (parent) breadcrumbs.push({ label: parent.name, href: partyPath(party, "locations", parent.slug) });

  return (
    <Layout title="Locations" party={data.partyNode ?? null}>
      <PageHeader
        breadcrumbs={breadcrumbs}
        subtitle={entityLabel(location.entityType)}
        title={location.name}
        icon={MapPin}
        description={location.summary ?? undefined}
      />

      <section className="mx-auto max-w-7xl px-6 pb-24">
        <div className="grid gap-10 md:grid-cols-[1fr_minmax(0,360px)]">
          <div>
            <EntitySections data={location as unknown as EntitySectionsData} skipRelationshipTypes={["location"]} />

            {children.length > 0 && (
              <Section title="Places Within" icon={Landmark}>
                <div className="grid gap-4 sm:grid-cols-2">
                  {children.map((child) => (
                    <Link
                      key={child.slug}
                      to={partyPath(party, "locations", child.slug)}
                      className="group rounded-lg border border-border/50 bg-card p-5 transition-colors hover:border-primary/30"
                    >
                      <p className="mb-1 text-xs tracking-wider uppercase text-muted-foreground">
                        {entityLabel(child.entityType)}
                      </p>
                      <h3 className="font-serif text-lg font-bold tracking-wide text-foreground">{child.name}</h3>
                    </Link>
                  ))}
                </div>
              </Section>
            )}
          </div>

          <div className="order-first flex h-fit flex-col gap-6 md:order-last">
            {location.image && (
              <div className="aspect-[4/3] overflow-hidden rounded-lg border border-border/50">
                <EntityImage image={location.image} alt={location.name} icon={MapPin} />
              </div>
            )}
            {location.pronounced && (
              <div className="rounded-lg border border-primary/30 bg-primary/10 px-4 py-3 text-center">
                <p className="text-xs tracking-widest uppercase text-primary/80">Pronounced</p>
                <p className="font-serif text-lg text-primary">{location.pronounced}</p>
              </div>
            )}
            <Details details={location.details} />
          </div>
        </div>
      </section>
    </Layout>
  );
}

export function Head({ data }: PageProps<Queries.LocationDetailQuery>) {
  const summary = data.location?.summary;
  return <Seo title={data.location?.name} description={summary ? stripLinks(summary) : undefined} />;
}

export const query = graphql`
  query LocationDetail($id: String!, $party: String!) {
    partyNode: party(slug: { eq: $party }) {
      slug
      name
    }
    location(id: { eq: $id }) {
      name
      entityType
      summary
      pronounced
      ...EntitySectionsFields
      parentLocation {
        name
        slug
      }
      childrenLocations {
        name
        slug
        entityType
      }
      image {
        childImageSharp {
          gatsbyImageData(width: 720, aspectRatio: 1.333, placeholder: BLURRED)
        }
      }
    }
  }
`;
