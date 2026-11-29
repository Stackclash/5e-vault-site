import React from "react";
import { graphql, PageProps } from "gatsby";
import { BookMarked, Gem, Shield, Sparkles } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Layout } from "../components/layout";
import { Seo } from "../components/seo";
import { PageHeader } from "../components/page-header";
import { EntityCard } from "../components/entity-card";
import { LORE_TYPE_ORDER, partyPath } from "../lib/entity-types";

const GROUPS: Record<string, { title: string; icon: LucideIcon }> = {
  faction: { title: "Factions", icon: Shield },
  "story-item": { title: "Items", icon: Gem },
  "story-deity": { title: "Deities & Powers", icon: Sparkles },
};

export default function LorePage({ data }: PageProps<Queries.LoreListQuery>) {
  const party = data.partyNode?.slug ?? "";
  const entries = data.entries.nodes;
  const groups = LORE_TYPE_ORDER.map((type) => ({
    type,
    ...GROUPS[type],
    nodes: entries.filter((e) => e.entityType === type),
  })).filter((g) => g.nodes.length > 0);

  return (
    <Layout title="Lore" party={data.partyNode ?? null}>
      <PageHeader
        breadcrumbs={[{ label: "Lore", href: partyPath(party, "lore") }]}
        subtitle="Things Learned"
        title="Lore"
        icon={BookMarked}
        description="Factions, items, and powers the party has come to know."
      />

      <section className="mx-auto max-w-7xl px-6 pb-24">
        {groups.length === 0 ? (
          <p className="text-muted-foreground">No lore recorded yet.</p>
        ) : (
          groups.map((group) => (
            <div key={group.type} className="mb-16 last:mb-0">
              <h2 className="mb-6 font-serif text-2xl font-bold tracking-wide text-foreground">
                {group.title}
                <span className="ml-2 text-sm font-normal text-muted-foreground">({group.nodes.length})</span>
              </h2>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {group.nodes.map((entry) => (
                  <EntityCard key={entry.slug} entity={entry} icon={group.icon} />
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
  return <Seo title="Lore" />;
}

export const query = graphql`
  query LoreList($party: String!) {
    partyNode: party(slug: { eq: $party }) {
      slug
      name
    }
    entries: allEntity(
      filter: { party: { eq: $party }, entityType: { in: ["faction", "story-item", "story-deity"] } }
      sort: { name: ASC }
    ) {
      nodes {
        ...EntityRefFields
        summary
      }
    }
  }
`;
