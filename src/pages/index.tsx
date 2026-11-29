import React from "react";
import { graphql, PageProps } from "gatsby";
import { Layout } from "../components/layout";
import { Seo } from "../components/seo";
import { HeroSection } from "../components/hero-section";
import { CampaignOverview } from "../components/campaign-overview";
import { CampaignParts } from "../components/campaign-parts";
import { HomePreviewSections } from "../components/home-preview-sections";
import { stripLinks } from "../lib/entity-text";
import { byLatestSession } from "../lib/sessions";

export default function IndexPage({ data }: PageProps<Queries.HomePageQuery>) {
  const campaign = data.campaign;
  const sessions = data.sessions.nodes;
  const recentNpcs = byLatestSession(data.npcs.nodes);
  const recentLocations = byLatestSession(data.locations.nodes);
  const recentQuests = byLatestSession(data.quests.nodes);

  return (
    <Layout title={campaign?.name ?? ""}>
      <HeroSection
        title={campaign?.name ?? ""}
        tagline={campaign?.summary ? stripLinks(campaign.summary) : undefined}
        counts={{
          sessions: sessions.length,
          locations: data.locations.nodes.length,
          npcs: data.npcs.nodes.length,
          quests: data.quests.nodes.length,
        }}
      />
      <CampaignOverview latestSession={sessions[0] ?? null} quests={recentQuests} />
      <CampaignParts campaigns={data.campaigns.nodes} />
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

export function Head() {
  return <Seo />;
}

export const query = graphql`
  query HomePage {
    campaign {
      name
      summary
    }
    campaigns: allCampaignPart(sort: { order: ASC }) {
      nodes {
        name
        slug
        status
        summary
        firstSession
        lastSession
      }
    }
    locations: allLocation {
      nodes {
        ...EntityRefFields
        summary
        sessionOrders
      }
    }
    npcs: allNpc {
      nodes {
        ...EntityRefFields
        summary
        sessionOrders
      }
    }
    sessions: allSession(sort: { order: DESC }) {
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
    quests: allQuest {
      nodes {
        ...EntityRefFields
        summary
        sessionOrders
      }
    }
  }
`;
