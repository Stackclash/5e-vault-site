import type { GatsbyNode } from "gatsby";
import { ENTITY_KINDS } from "../../src/lib/entity-types";

const ENTITY_FIELDS = `
  id: ID!
  party: String!
  name: String!
  slug: String!
  entityType: String!
  pronounced: String
  summary: String
  publicBody: String
  facts: [Fact!]!
  details: [Detail!]!
  imagePaths: [String!]!
  sessionSlugs: [String!]!
  sessionOrders: [Int!]!
  image: File
  relationships: [Relationship!]!
  inboundRelationships: [Relationship!]!
  appearances: [Session!]!
`;

const LOCATION_FIELDS = `
  parentLocation: Location
  childrenLocations: [Location!]!
`;

const PLAYER_FIELDS = `
  portraitUrl: String
  sheetUrl: String
  active: Boolean
`;

const createSchemaCustomization: GatsbyNode["createSchemaCustomization"] = ({ actions }) => {
  const entityTypes = Object.values(ENTITY_KINDS)
    .map(({ typeName, isLocation }) =>
      isLocation
        ? `type ${typeName} implements Node & Entity & Location @dontInfer {${ENTITY_FIELDS}${LOCATION_FIELDS}}`
        : `type ${typeName} implements Node & Entity @dontInfer {${ENTITY_FIELDS}${typeName === "Player" ? PLAYER_FIELDS : ""}}`,
    )
    .join("\n");

  actions.createTypes(`
    type Party implements Node @dontInfer {
      slug: String!
      name: String!
      summary: String
      homeCampaign: String!
      latestSession: String
      exportedAt: Date @dateformat
    }

    type CampaignPart implements Node @dontInfer {
      party: String!
      name: String!
      slug: String!
      order: Int!
      summary: String
      status: String
      levelRange: String
      firstSession: Int
      lastSession: Int
    }

    type Fact {
      party: String!
      text: String!
      sessionSlug: String
      session: Session
    }

    type Detail {
      label: String!
      values: [String!]!
    }

    type Relationship {
      type: String!
      entity: Entity
    }

    type SessionEntity {
      role: String!
      entity: Entity
    }

    type Session implements Node @dontInfer {
      party: String!
      number: Int!
      order: Int!
      slug: String!
      campaignSlug: String
      campaignPart: CampaignPart
      name: String!
      date: Date @dateformat
      fcDate: String
      fcEnd: String
      summary: String
      publicBody: String
      entities: [SessionEntity!]!
    }

    interface Entity implements Node {${ENTITY_FIELDS}}

    interface Location implements Node & Entity {${ENTITY_FIELDS}${LOCATION_FIELDS}}

    ${entityTypes}
  `);
};

export default createSchemaCustomization;
