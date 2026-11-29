import fs from "fs";
import path from "path";
import type { GatsbyNode, Node } from "gatsby";
import {
  campaignNodeData,
  campaignPartNodeData,
  entityNodeData,
  routeMap,
  sessionNodeData,
  sessionOrder,
  type ExportEntity,
  type ExportMeta,
  type ExportSession,
} from "../export";

// Only the vault exporter's output (sourced as "export" from data/) becomes content nodes.
const onCreateNode: GatsbyNode["onCreateNode"] = async ({
  node,
  actions,
  createNodeId,
  createContentDigest,
  loadNodeContent,
  reporter,
}) => {
  if (node.internal.type !== "File" || node.sourceInstanceName !== "export") return;
  const file = node as Node & { base: string; dir: string; relativeDirectory: string; absolutePath: string };
  if (!["entities.json", "sessions.json", "meta.json"].includes(file.base)) return;

  const { createNode, createParentChildLink } = actions;
  const content = JSON.parse(await loadNodeContent(node));
  const warnUnresolved = (slug: string) =>
    reporter.warn(`${file.relativeDirectory}/${file.base}: link to unknown entity "${slug}" rendered as plain text`);

  const emit = (key: string, type: string, data: Record<string, unknown>) => {
    const child = {
      ...data,
      id: createNodeId(`${file.relativeDirectory}/${key}`),
      parent: node.id,
      children: [],
      internal: { type, contentDigest: createContentDigest(data) },
    };
    createNode(child);
    createParentChildLink({ parent: node, child: child as unknown as Node });
  };

  // Links in sessions.json need every entity's route, so both files read entities.json; entities read
  // sessions.json for play order (numbers restart per campaign, so they cannot order sessions).
  const entitiesFile = path.join(file.dir, "entities.json");
  const sessionsFile = path.join(file.dir, "sessions.json");

  if (file.base === "entities.json") {
    const entities = content as ExportEntity[];
    const pathForSlug = routeMap(entities);
    const order = fs.existsSync(sessionsFile) ? sessionOrder(JSON.parse(fs.readFileSync(sessionsFile, "utf8")) as ExportSession[]) : new Map();
    for (const e of entities) {
      const mapped = entityNodeData(e, pathForSlug, file.relativeDirectory, warnUnresolved, order);
      if (!mapped) {
        reporter.warn(`entities.json: unknown entity type "${e.type}" (${e.slug}) skipped`);
        continue;
      }
      emit(`entity/${e.slug}`, mapped.typeName, mapped.data);
    }
  } else if (file.base === "sessions.json") {
    const pathForSlug = routeMap(JSON.parse(fs.readFileSync(entitiesFile, "utf8")) as ExportEntity[]);
    (content as ExportSession[]).forEach((s, i) => emit(`session/${s.slug}`, "Session", sessionNodeData(s, pathForSlug, warnUnresolved, i)));
  } else {
    const meta = content as ExportMeta;
    emit("campaign", "Campaign", campaignNodeData(meta));
    (meta.campaigns ?? []).forEach((c, i) => emit(`campaign-part/${c.slug}`, "CampaignPart", campaignPartNodeData(c, i)));
  }
};

export default onCreateNode;
