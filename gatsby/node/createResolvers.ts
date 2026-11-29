import type { GatsbyNode } from "gatsby";
import { ENTITY_KINDS } from "../../src/lib/entity-types";
import { indexByParty, inParty } from "./party-index";

interface Ref { type: string; target: string }
interface EntityNode {
  party: string;
  slug: string;
  entityType: string;
  name: string;
  relationshipRefs: Ref[];
  sessionSlugs: string[];
  imagePaths: string[];
}
interface SessionNode { party: string; slug: string }
interface CampaignPartNode { party: string; slug: string }

async function all<T>(context: any, type: string): Promise<T[]> {
  const { entries } = await context.nodeModel.findAll({ type });
  return Array.from(entries) as T[];
}

// Every lookup is by (party, slug): slugs are unique only within one party's export.
const findEntity = async (context: any) => indexByParty(await all<EntityNode>(context, "Entity"));
const findSession = async (context: any) => indexByParty(await all<SessionNode>(context, "Session"));

const isLocation = (e: EntityNode | undefined) => !!e && !!ENTITY_KINDS[e.entityType]?.isLocation;
const byName = (a: EntityNode, b: EntityNode) => a.name.localeCompare(b.name);

const entityResolvers = {
  relationships: {
    resolve: async (source: EntityNode, _args: unknown, context: any) => {
      const find = await findEntity(context);
      return (source.relationshipRefs ?? [])
        .map((r) => ({ type: r.type, entity: find(source.party, r.target) ?? null }))
        .filter((r) => r.entity);
    },
  },
  inboundRelationships: {
    resolve: async (source: EntityNode, _args: unknown, context: any) => {
      const entities = inParty(await all<EntityNode>(context, "Entity"), source.party);
      return entities
        .flatMap((e) => (e.relationshipRefs ?? []).filter((r) => r.target === source.slug).map((r) => ({ type: r.type, entity: e })))
        .sort((a, b) => a.type.localeCompare(b.type) || byName(a.entity, b.entity));
    },
  },
  appearances: {
    resolve: async (source: EntityNode, _args: unknown, context: any) => {
      const find = await findSession(context);
      return (source.sessionSlugs ?? []).map((s) => find(source.party, s)).filter(Boolean);
    },
  },
  // imagePaths already start with the party's data/ folder, so this lookup cannot cross parties.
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
      const parent = (await findEntity(context))(source.party, ref.target);
      return isLocation(parent) ? parent : null;
    },
  },
  childrenLocations: {
    resolve: async (source: EntityNode, _args: unknown, context: any) => {
      const entities = inParty(await all<EntityNode>(context, "Entity"), source.party);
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
        resolve: async (source: { party: string; sessionSlug: string | null }, _args: unknown, context: any) =>
          source.sessionSlug == null ? null : (await findSession(context))(source.party, source.sessionSlug) ?? null,
      },
    },
    Session: {
      campaignPart: {
        resolve: async (source: { party: string; campaignSlug: string | null }, _args: unknown, context: any) =>
          source.campaignSlug == null
            ? null
            : indexByParty(await all<CampaignPartNode>(context, "CampaignPart"))(source.party, source.campaignSlug) ?? null,
      },
      entities: {
        resolve: async (source: { party: string; entityRefs: { role: string; target: string }[] }, _args: unknown, context: any) => {
          const find = await findEntity(context);
          return (source.entityRefs ?? [])
            .map((r) => ({ role: r.role, entity: find(source.party, r.target) ?? null }))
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
