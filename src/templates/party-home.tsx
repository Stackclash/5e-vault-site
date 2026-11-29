import React from "react";
import { graphql, PageProps } from "gatsby";
import { Layout } from "../components/layout";
import { Seo } from "../components/seo";
import { HeroSection } from "../components/hero-section";
import { CampaignOverview } from "../components/campaign-overview";
import { CampaignParts } from "../components/campaign-parts";
import { HomePreviewSections } from "../components/home-preview-sections";
import { PlayerCard } from "../components/player-card";
import { SectionHeader } from "../components/section-header";
import { Users } from "lucide-react";
import { stripLinks } from "../lib/entity-text";
import { byLatestSession } from "../lib/sessions";

export default function PartyHome({ data }: PageProps<Queries.PartyHomeQuery>) {
  const party = data.partyNode;
  const roster = data.players.nodes.filter((p) => p.active !== false);
  const sessions = data.sessions.nodes;
  const recentNpcs = byLatestSession(data.npcs.nodes);
  const recentLocations = byLatestSession(data.locations.nodes);
  const recentQuests = byLatestSession(data.quests.nodes);

  return (
    <Layout title={party?.name ?? ""} party={party ? { slug: party.slug, name: party.name } : null}>
      <HeroSection
        title={party?.name ?? ""}
        tagline={party?.summary ? stripLinks(party.summary) : undefined}
        counts={{
          sessions: sessions.length,
          locations: data.locations.nodes.length,
          npcs: data.npcs.nodes.length,
          quests: data.quests.nodes.length,
        }}
      />
      <CampaignOverview latestSession={sessions[0] ?? null} quests={recentQuests} />
      <CampaignParts campaigns={data.campaigns.nodes} />
      {roster.length > 0 && (
        <section className="mx-auto max-w-7xl px-6 py-16">
          <SectionHeader subtitle="Player Characters" title="The Party" icon={Users} />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {roster.map((pc) => (
              <PlayerCard key={pc.slug} pc={pc} />
            ))}
          </div>
        </section>
      )}
      <div className="mx-auto max-w-7xl px-6">
        <div className="h-px bg-border/30" />
      </div>
      <HomePreviewSections
        locations={recentLocations}
        npcs={recentNpcs}
        sessions={sessions}
        quests={recentQuests}
      />
    </Layout>
  );
}

export function Head({ data }: PageProps<Queries.PartyHomeQuery>) {
  return <Seo title={data.partyNode?.name} />;
}

export const query = graphql`
  query PartyHome($party: String!) {
    partyNode: party(slug: { eq: $party }) {
      slug
      name
      summary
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
    campaigns: allCampaignPart(filter: { party: { eq: $party } }, sort: { order: ASC }) {
      nodes {
        name
        slug
        status
        summary
        firstSession
        lastSession
      }
    }
    locations: allLocation(filter: { party: { eq: $party } }) {
      nodes {
        ...EntityRefFields
        summary
        sessionOrders
      }
    }
    npcs: allNpc(filter: { party: { eq: $party } }) {
      nodes {
        ...EntityRefFields
        summary
        sessionOrders
      }
    }
    sessions: allSession(filter: { party: { eq: $party } }, sort: { order: DESC }) {
      nodes {
        name
        slug
        number
        campaignPart {
          name
        }
        summary
        date(formatString: "MMMM D, YYYY")
      }
    }
    quests: allQuest(filter: { party: { eq: $party } }) {
      nodes {
        ...EntityRefFields
        summary
        sessionOrders
      }
    }
  }
`;
