import React from "react";
import { partyPath } from "../lib/entity-types";
import { graphql, PageProps } from "gatsby";
import { Swords } from "lucide-react";
import { Layout } from "../components/layout";
import { Seo } from "../components/seo";
import { PageHeader } from "../components/page-header";
import { EntityCard } from "../components/entity-card";
import { byLatestSession, sessionLabel } from "../lib/sessions";

export default function QuestsPage({ data }: PageProps<Queries.QuestsListQuery>) {
  const party = data.partyNode?.slug ?? "";
  const quests = byLatestSession(data.quests.nodes);

  return (
    <Layout title="Quests" party={data.partyNode ?? null}>
      <PageHeader
        breadcrumbs={[{ label: "Quests", href: partyPath(party, "quests") }]}
        subtitle="Party Objectives"
        title="Quests"
        icon={Swords}
        description="What the party has set out to do, most recently pursued first."
      />

      <section className="mx-auto max-w-4xl px-6 pb-24">
        {quests.length === 0 ? (
          <p className="text-muted-foreground">No quests recorded yet.</p>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {quests.map((quest) => {
              const last = quest.appearances[quest.appearances.length - 1];
              return (
                <EntityCard
                  key={quest.slug}
                  entity={quest}
                  icon={Swords}
                  eyebrow={last ? `Last pursued in ${sessionLabel(last)}` : "Quest"}
                />
              );
            })}
          </div>
        )}
      </section>
    </Layout>
  );
}

export function Head() {
  return <Seo title="Quests" />;
}

export const query = graphql`
  query QuestsList($party: String!) {
    partyNode: party(slug: { eq: $party }) {
      slug
      name
    }
    quests: allQuest(filter: { party: { eq: $party } }, sort: { name: ASC }) {
      nodes {
        ...EntityRefFields
        summary
        sessionOrders
        appearances {
          number
          campaignPart {
            name
          }
        }
      }
    }
  }
`;
