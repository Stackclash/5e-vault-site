import type { GatsbyNode } from "gatsby";
import { ENTITY_KINDS } from "../../src/lib/entity-types";

interface Ref { type: string; target: string }
interface EntityNode {
  slug: string;
  entityType: string;
  name: string;
  relationshipRefs: Ref[];
  sessionSlugs: string[];
  imagePaths: string[];
}

async function all<T>(context: any, type: string): Promise<T[]> {
  const { entries } = await context.nodeModel.findAll({ type });
  return Array.from(entries) as T[];
}

async function entitiesBySlug(context: any): Promise<Map<string, EntityNode>> {
  return new Map((await all<EntityNode>(context, "Entity")).map((e) => [e.slug, e]));
}

// Session numbers restart per campaign; the slug is the session's key.
async function sessionsBySlug(context: any): Promise<Map<string, any>> {
  return new Map((await all<any>(context, "Session")).map((s) => [s.slug, s]));
}

const isLocation = (e: EntityNode | undefined) => !!e && !!ENTITY_KINDS[e.entityType]?.isLocation;
const byName = (a: EntityNode, b: EntityNode) => a.name.localeCompare(b.name);

const entityResolvers = {
  relationships: {
    resolve: async (source: EntityNode, _args: unknown, context: any) => {
      const bySlug = await entitiesBySlug(context);
      return (source.relationshipRefs ?? [])
        .map((r) => ({ type: r.type, entity: bySlug.get(r.target) ?? null }))
        .filter((r) => r.entity);
    },
  },
  inboundRelationships: {
    resolve: async (source: EntityNode, _args: unknown, context: any) => {
      const entities = await all<EntityNode>(context, "Entity");
      return entities
        .flatMap((e) => (e.relationshipRefs ?? []).filter((r) => r.target === source.slug).map((r) => ({ type: r.type, entity: e })))
        .sort((a, b) => a.type.localeCompare(b.type) || byName(a.entity, b.entity));
    },
  },
  appearances: {
    resolve: async (source: EntityNode, _args: unknown, context: any) => {
      const sessions = await sessionsBySlug(context);
      return (source.sessionSlugs ?? []).map((s) => sessions.get(s)).filter(Boolean);
    },
  },
  image: {
    resolve: async (source: EntityNode, _args: unknown, context: any) => {
      const [first] = source.imagePaths ?? [];
      if (!first) return null;
      return context.nodeModel.findOne({
        type: "File",
        query: { filter: { sourceInstanceName: { eq: "export" }, relativePath: { eq: first } } },
      });
    },
  },
};

const locationResolvers = {
  parentLocation: {
    resolve: async (source: EntityNode, _args: unknown, context: any) => {
      const ref = (source.relationshipRefs ?? []).find((r) => r.type === "location");
      if (!ref) return null;
      const parent = (await entitiesBySlug(context)).get(ref.target);
      return isLocation(parent) ? parent : null;
    },
  },
  childrenLocations: {
    resolve: async (source: EntityNode, _args: unknown, context: any) => {
      const entities = await all<EntityNode>(context, "Entity");
      return entities
        .filter((e) => isLocation(e) && (e.relationshipRefs ?? []).some((r) => r.type === "location" && r.target === source.slug))
        .sort(byName);
    },
  },
};

const createResolvers: GatsbyNode["createResolvers"] = ({ createResolvers }) => {
  const resolvers: Record<string, any> = {
    Fact: {
      session: {
        resolve: async (source: { sessionSlug: string | null }, _args: unknown, context: any) =>
          source.sessionSlug == null ? null : (await sessionsBySlug(context)).get(source.sessionSlug) ?? null,
      },
    },
    Session: {
      campaignPart: {
        resolve: async (source: { campaignSlug: string | null }, _args: unknown, context: any) =>
          source.campaignSlug == null
            ? null
            : (await all<any>(context, "CampaignPart")).find((c) => c.slug === source.campaignSlug) ?? null,
      },
      entities: {
        resolve: async (source: { entityRefs: { role: string; target: string }[] }, _args: unknown, context: any) => {
          const bySlug = await entitiesBySlug(context);
          return (source.entityRefs ?? [])
            .map((r) => ({ role: r.role, entity: bySlug.get(r.target) ?? null }))
            .filter((r) => r.entity);
        },
      },
    },
  };
  for (const { typeName, isLocation: loc } of Object.values(ENTITY_KINDS)) {
    resolvers[typeName] = loc ? { ...entityResolvers, ...locationResolvers } : entityResolvers;
  }
  createResolvers(resolvers);
};

export default createResolvers;
