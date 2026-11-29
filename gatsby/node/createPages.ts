import type { GatsbyNode } from "gatsby";
import path from "path";
import { ENTITY_KINDS, entityPath, partyPath } from "../../src/lib/entity-types";
import { sessionNav } from "../session-nav";

interface SessionPageNode {
  id: string;
  party: string;
  order: number;
  slug: string;
  name: string;
  number: number;
  campaignPart: { name: string } | null;
}

interface SiteQueryResult {
  parties: { nodes: { slug: string }[] };
  entities: { nodes: { id: string; party: string; slug: string; entityType: string }[] };
  sessions: { nodes: SessionPageNode[] };
}

// Each party section's list pages: route segment → template.
const LIST_PAGES: Record<string, string> = {
  players: "players-list.tsx",
  npcs: "npcs-list.tsx",
  locations: "locations-list.tsx",
  quests: "quests-list.tsx",
  lore: "lore-list.tsx",
  sessions: "sessions-list.tsx",
};

function templateFor(entityType: string): string {
  const kind = ENTITY_KINDS[entityType];
  if (kind.base === "players") return "player-detail.tsx";
  if (kind.base === "npcs") return "npc-detail.tsx";
  if (kind.isLocation) return "location-detail.tsx";
  return "entity-detail.tsx";
}

const template = (file: string) => path.resolve(`./src/templates/${file}`);

const createPages: GatsbyNode["createPages"] = async ({ graphql, actions, reporter }) => {
  const { createPage } = actions;

  const result = await graphql<SiteQueryResult>(`
    query PageData {
      parties: allParty {
        nodes {
          slug
        }
      }
      entities: allEntity {
        nodes {
          id
          party
          slug
          entityType
        }
      }
      sessions: allSession {
        nodes {
          id
          party
          order
          slug
          name
          number
          campaignPart {
            name
          }
        }
      }
    }
  `);

  if (result.errors) {
    reporter.panicOnBuild("Error loading content for page generation", result.errors);
    return;
  }

  for (const { slug: party } of result.data?.parties.nodes ?? []) {
    createPage({ path: partyPath(party), component: template("party-home.tsx"), context: { party } });
    for (const [segment, file] of Object.entries(LIST_PAGES)) {
      createPage({ path: partyPath(party, segment), component: template(file), context: { party } });
    }
  }

  for (const entity of result.data?.entities.nodes ?? []) {
    const pagePath = entityPath(entity.party, entity.entityType, entity.slug);
    if (!pagePath) continue;
    createPage({
      path: pagePath,
      component: template(templateFor(entity.entityType)),
      context: { id: entity.id, party: entity.party },
    });
  }

  const sessions = result.data?.sessions.nodes ?? [];
  const nav = sessionNav(sessions);
  const ref = (s: SessionPageNode | null) =>
    s ? { slug: s.slug, name: s.name, number: s.number, campaign: s.campaignPart?.name ?? null } : null;
  for (const session of sessions) {
    const { prev, next } = nav.get(session)!;
    createPage({
      path: partyPath(session.party, "sessions", session.slug),
      component: template("session-detail.tsx"),
      context: { id: session.id, party: session.party, prev: ref(prev), next: ref(next) },
    });
  }
};

export default createPages;
