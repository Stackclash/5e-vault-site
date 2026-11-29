import type { GatsbyNode } from "gatsby";
import path from "path";
import { ENTITY_KINDS, entityPath } from "../../src/lib/entity-types";

interface SiteQueryResult {
  entities: { nodes: { id: string; slug: string; entityType: string }[] };
  sessions: { nodes: { id: string; slug: string; name: string; number: number; campaignPart: { name: string } | null }[] };
}

function templateFor(entityType: string): string {
  const kind = ENTITY_KINDS[entityType];
  if (kind.base === "players") return "player-detail.tsx";
  if (kind.base === "npcs") return "npc-detail.tsx";
  if (kind.isLocation) return "location-detail.tsx";
  return "entity-detail.tsx";
}

const createPages: GatsbyNode["createPages"] = async ({ graphql, actions, reporter }) => {
  const { createPage } = actions;

  const result = await graphql<SiteQueryResult>(`
    query PageData {
      entities: allEntity {
        nodes {
          id
          slug
          entityType
        }
      }
      sessions: allSession(sort: { order: ASC }) {
        nodes {
          id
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

  for (const entity of result.data?.entities.nodes ?? []) {
    const pagePath = entityPath(entity.entityType, entity.slug);
    if (!pagePath) continue;
    createPage({
      path: pagePath,
      component: path.resolve(`./src/templates/${templateFor(entity.entityType)}`),
      context: { id: entity.id },
    });
  }

  const sessions = result.data?.sessions.nodes ?? [];
  sessions.forEach((session, index) => {
    const nav = (s: (typeof sessions)[number] | undefined) =>
      s ? { slug: s.slug, name: s.name, number: s.number, campaign: s.campaignPart?.name ?? null } : null;
    createPage({
      path: `/sessions/${session.slug}`,
      component: path.resolve(`./src/templates/session-detail.tsx`),
      context: { id: session.id, prev: nav(sessions[index - 1]), next: nav(sessions[index + 1]) },
    });
  });
};

export default createPages;
