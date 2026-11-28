import { describe, expect, it } from "vitest";
import { campaignPartNodeData, entityNodeData, routeMap, sessionNodeData, type ExportEntity, type ExportSession } from "./export";
import { sessionRange } from "../src/lib/sessions";
import { paragraphs, parseLinkedText, rewriteEntityLinks, stripLinks } from "../src/lib/entity-text";
import { entityPath, inboundRelationshipLabel, relationshipLabel } from "../src/lib/entity-types";

const entity = (over: Partial<ExportEntity>): ExportEntity => ({
  slug: "x",
  name: "X",
  type: "npc",
  pronounced: "",
  summary: "",
  publicBody: "",
  facts: [],
  relationships: [],
  sessions: [],
  images: [],
  fields: {},
  ...over,
});

const urwin = entity({ slug: "urwin-martikov", name: "Urwin Martikov" });
const vallaki = entity({
  slug: "vallaki",
  name: "Vallaki",
  type: "settlement",
  summary: "Governed by [Urwin Martikov](entity:urwin-martikov).",
  relationships: [{ type: "location", target: "barovia" }],
  fields: { rulers: ["[Urwin Martikov](entity:urwin-martikov)"], population: 1200 },
  images: ["images/vallaki-1.webp"],
  facts: [{ text: "A fact.", session: null }],
});

describe("entityPath", () => {
  it("routes each kind", () => {
    expect(entityPath("npc", "a")).toBe("/npcs/a");
    expect(entityPath("place-of-interest", "a")).toBe("/locations/a");
    expect(entityPath("plane", "a")).toBe("/locations/a");
    expect(entityPath("quest", "a")).toBe("/quests/a");
    expect(entityPath("story-item", "a")).toBe("/lore/a");
    expect(entityPath("mystery", "a")).toBeNull();
  });
});

describe("relationship labels", () => {
  it("reads outbound and inbound edges", () => {
    expect(relationshipLabel("works-at")).toBe("Works at");
    expect(inboundRelationshipLabel("father")).toBe("Father of");
    expect(inboundRelationshipLabel("member")).toBe("Members");
  });
});

describe("rewriteEntityLinks", () => {
  const paths = routeMap([urwin, vallaki]);

  it("turns entity links into site paths", () => {
    expect(rewriteEntityLinks("See [Urwin](entity:urwin-martikov).", paths)).toBe("See [Urwin](/npcs/urwin-martikov).");
  });

  it("reduces unknown slugs to plain text and reports them", () => {
    const missing: string[] = [];
    expect(rewriteEntityLinks("[Nobody](entity:nobody) here", paths, (s) => missing.push(s))).toBe("Nobody here");
    expect(missing).toEqual(["nobody"]);
  });
});

describe("parseLinkedText", () => {
  it("splits text around site links", () => {
    expect(parseLinkedText("Met [Urwin](/npcs/urwin) in [Vallaki](/locations/vallaki).")).toEqual([
      { text: "Met " },
      { text: "Urwin", to: "/npcs/urwin" },
      { text: " in " },
      { text: "Vallaki", to: "/locations/vallaki" },
      { text: "." },
    ]);
  });

  it("leaves non-site links as text", () => {
    expect(parseLinkedText("[x](https://example.com)")).toEqual([{ text: "[x](https://example.com)" }]);
  });

  it("strips links and splits paragraphs", () => {
    expect(stripLinks("Met [Urwin](/npcs/urwin).")).toBe("Met Urwin.");
    expect(paragraphs("One.\n\n  \nTwo\nlines.")).toEqual(["One.", "Two\nlines."]);
  });
});

describe("entityNodeData", () => {
  const paths = routeMap([urwin, vallaki]);

  it("maps an export record to a typed node", () => {
    const mapped = entityNodeData(vallaki, paths, "hunt-for-vecna")!;
    expect(mapped.typeName).toBe("Settlement");
    expect(mapped.data).toMatchObject({
      slug: "vallaki",
      entityType: "settlement",
      pronounced: null,
      summary: "Governed by [Urwin Martikov](/npcs/urwin-martikov).",
      publicBody: null,
      facts: [{ text: "A fact.", sessionNumber: null }],
      relationshipRefs: [{ type: "location", target: "barovia" }],
      imagePaths: ["hunt-for-vecna/images/vallaki-1.webp"],
      details: [
        { label: "Rulers", values: ["[Urwin Martikov](/npcs/urwin-martikov)"] },
        { label: "Population", values: ["1200"] },
      ],
    });
  });

  it("never emits a node's reserved `fields` key", () => {
    expect(entityNodeData(vallaki, paths, "d")!.data).not.toHaveProperty("fields");
  });

  it("skips unknown types", () => {
    expect(entityNodeData(entity({ type: "mystery" }), paths, "d")).toBeNull();
  });
});

describe("sessionNodeData", () => {
  it("maps a session", () => {
    const s: ExportSession = {
      number: 49,
      slug: "s49-willed-into-being",
      title: "Willed Into Being",
      date: "2026-11-14",
      fcDate: "973-2-31",
      fcEnd: "",
      summary: "[Urwin](entity:urwin-martikov) waved.",
      publicBody: "",
      entities: [{ role: "met", target: "urwin-martikov" }],
    };
    expect(sessionNodeData(s, routeMap([urwin]))).toEqual({
      number: 49,
      slug: "s49-willed-into-being",
      campaignSlug: null,
      name: "Willed Into Being",
      date: "2026-11-14",
      fcDate: "973-2-31",
      fcEnd: null,
      summary: "[Urwin](/npcs/urwin-martikov) waved.",
      publicBody: null,
      entityRefs: [{ role: "met", target: "urwin-martikov" }],
    });
  });

  it("carries the session's campaign when the export has one", () => {
    const s = { number: 12, slug: "s12-sanctuary", campaign: "curse-of-strahd", title: "Sanctuary", date: "", fcDate: "", fcEnd: "", summary: "", publicBody: "", entities: [] };
    expect(sessionNodeData(s, routeMap([])).campaignSlug).toBe("curse-of-strahd");
  });
});

describe("campaignPartNodeData", () => {
  it("maps a campaign and keeps its order", () => {
    const c = { name: "Curse of Strahd", slug: "curse-of-strahd", summary: "Mists.", status: "finished", levelRange: "1–10", firstSession: 0, lastSession: 34 };
    expect(campaignPartNodeData(c, 0)).toEqual({
      name: "Curse of Strahd", slug: "curse-of-strahd", order: 0, summary: "Mists.", status: "finished", levelRange: "1–10", firstSession: 0, lastSession: 34,
    });
    expect(campaignPartNodeData({ ...c, summary: "", status: "", firstSession: null, lastSession: null }, 1)).toMatchObject({ summary: null, status: null, firstSession: null });
  });
});

describe("sessionRange", () => {
  it("labels a range, a single session, or nothing", () => {
    expect(sessionRange(0, 34)).toBe("Sessions 0–34");
    expect(sessionRange(35, 35)).toBe("Session 35");
    expect(sessionRange(null, null)).toBeNull();
  });
});
