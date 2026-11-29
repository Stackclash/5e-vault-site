import { describe, expect, it } from "vitest";
import { campaignPartNodeData, entityNodeData, partyNodeData, partySlugError, routeMap, sessionNodeData, sessionOrder, type ExportEntity, type ExportMeta, type ExportSession } from "./export";
import { byLatestSession, sessionLabel, sessionRange } from "../src/lib/sessions";
import { paragraphs, parseLinkedText, rewriteEntityLinks, stripLinks } from "../src/lib/entity-text";
import { entityPath, partyPath, inboundRelationshipLabel, relationshipLabel } from "../src/lib/entity-types";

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
    expect(entityPath("mc", "npc", "a")).toBe("/mc/npcs/a");
    expect(entityPath("mc", "place-of-interest", "a")).toBe("/mc/locations/a");
    expect(entityPath("mc", "plane", "a")).toBe("/mc/locations/a");
    expect(entityPath("mc", "quest", "a")).toBe("/mc/quests/a");
    expect(entityPath("mc", "story-item", "a")).toBe("/mc/lore/a");
    expect(entityPath("mc", "mystery", "a")).toBeNull();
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
  const paths = routeMap([urwin, vallaki], "mc");

  it("turns entity links into site paths", () => {
    expect(rewriteEntityLinks("See [Urwin](entity:urwin-martikov).", paths)).toBe("See [Urwin](/mc/npcs/urwin-martikov).");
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
  const paths = routeMap([urwin, vallaki], "mc");

  it("maps an export record to a typed node", () => {
    const mapped = entityNodeData(vallaki, paths, "hunt-for-vecna")!;
    expect(mapped.typeName).toBe("Settlement");
    expect(mapped.data).toMatchObject({
      slug: "vallaki",
      entityType: "settlement",
      pronounced: null,
      summary: "Governed by [Urwin Martikov](/mc/npcs/urwin-martikov).",
      publicBody: null,
      facts: [{ text: "A fact.", sessionSlug: null }],
      relationshipRefs: [{ type: "location", target: "barovia" }],
      imagePaths: ["hunt-for-vecna/images/vallaki-1.webp"],
      details: [
        { label: "Rulers", values: ["[Urwin Martikov](/mc/npcs/urwin-martikov)"] },
        { label: "Population", values: ["1200"] },
      ],
    });
  });

  it("never emits a node's reserved `fields` key", () => {
    expect(entityNodeData(vallaki, paths, "d")!.data).not.toHaveProperty("fields");
  });

  it("references sessions by slug and records their play order", () => {
    const order = sessionOrder([
      { slug: "curse-of-strahd-s12-sanctuary" },
      { slug: "hunt-for-vecna-s12-duskferry" },
    ] as ExportSession[]);
    const e = entity({
      sessions: ["curse-of-strahd-s12-sanctuary", "hunt-for-vecna-s12-duskferry"],
      facts: [{ text: "A fact.", session: "hunt-for-vecna-s12-duskferry" }],
    });
    expect(entityNodeData(e, paths, "d", undefined, order)!.data).toMatchObject({
      sessionSlugs: ["curse-of-strahd-s12-sanctuary", "hunt-for-vecna-s12-duskferry"],
      sessionOrders: [0, 1],
      facts: [{ text: "A fact.", sessionSlug: "hunt-for-vecna-s12-duskferry" }],
    });
  });

  it("skips unknown types", () => {
    expect(entityNodeData(entity({ type: "mystery" }), paths, "d")).toBeNull();
  });
});

describe("sessionNodeData", () => {
  it("maps a session", () => {
    const s: ExportSession = {
      number: 15,
      slug: "hunt-for-vecna-s15-willed-into-being",
      title: "Willed Into Being",
      date: "2026-11-14",
      fcDate: "973-2-31",
      fcEnd: "",
      summary: "[Urwin](entity:urwin-martikov) waved.",
      publicBody: "",
      entities: [{ role: "met", target: "urwin-martikov" }],
    };
    expect(sessionNodeData(s, routeMap([urwin], "mc"), undefined, 49)).toEqual({
      number: 15,
      order: 49,
      slug: "hunt-for-vecna-s15-willed-into-being",
      campaignSlug: null,
      name: "Willed Into Being",
      date: "2026-11-14",
      fcDate: "973-2-31",
      fcEnd: null,
      summary: "[Urwin](/mc/npcs/urwin-martikov) waved.",
      publicBody: null,
      entityRefs: [{ role: "met", target: "urwin-martikov" }],
    });
  });

  it("carries the session's campaign when the export has one", () => {
    const s = { number: 12, slug: "curse-of-strahd-s12-sanctuary", campaign: "curse-of-strahd", title: "Sanctuary", date: "", fcDate: "", fcEnd: "", summary: "", publicBody: "", entities: [] };
    expect(sessionNodeData(s, routeMap([], "mc")).campaignSlug).toBe("curse-of-strahd");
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
    expect(sessionRange(15, 15)).toBe("Session 15");
    expect(sessionRange(null, null)).toBeNull();
  });
});

describe("session order and labels", () => {
  it("orders by play order, not by session number", () => {
    const items = [
      { name: "Strahd", sessionOrders: [33] },
      { name: "Izek", sessionOrders: [10, 49] },
      { name: "Nobody", sessionOrders: [] },
    ];
    expect(byLatestSession(items).map((i) => i.name)).toEqual(["Izek", "Strahd", "Nobody"]);
  });

  it("names a session with its campaign", () => {
    expect(sessionLabel({ number: 7, campaignPart: { name: "The Hunt for Vecna" } })).toBe("The Hunt for Vecna, Session 7");
    expect(sessionLabel({ number: 7, campaignPart: null })).toBe("Session 7");
  });
});

describe("player characters", () => {
  const faerah = entity({
    slug: "faerah-duskrane",
    name: "Faerah Duskrane",
    type: "player",
    fields: {
      active: false,
      race: "Elf Drow",
      classes: [{ name: "Rogue", subclass: "Rogue Swashbuckler (XGE)", level: 11 }],
      level: 11,
      image: "https://www.dndbeyond.com/avatars/1.jpeg",
      url: "https://dndbeyond.com/characters/1",
      description: { gender: "Female", weight: null },
      ac: 18,
      speed: 30,
      passives: { perception: 15 },
      proficiencies: { languages: ["Common", "Elvish"] },
    },
  });

  it("routes PCs under /players", () => {
    expect(entityPath("mc", "player", "a")).toBe("/mc/players/a");
  });

  it("flattens the sheet fields into labelled details", () => {
    const mapped = entityNodeData(faerah, routeMap([faerah], "mc"), "d")!;
    expect(mapped.typeName).toBe("Player");
    expect(mapped.data).toMatchObject({ portraitUrl: "https://www.dndbeyond.com/avatars/1.jpeg", sheetUrl: "https://dndbeyond.com/characters/1", active: false });
    expect(mapped.data.details).toEqual([
      { label: "Class", values: ["Rogue 11 (Swashbuckler)"] },
      { label: "Level", values: ["11"] },
      { label: "Race", values: ["Elf Drow"] },
      { label: "Armor class", values: ["18"] },
      { label: "Speed", values: ["30 ft."] },
      { label: "Passive scores", values: ["Perception 15"] },
      { label: "Gender", values: ["Female"] },
      { label: "Languages", values: ["Common", "Elvish"] },
    ]);
  });

  it("drops a non-https portrait or sheet link", () => {
    const pc = entity({ type: "player", fields: { image: "javascript:alert(1)", url: "http://x" } });
    expect(entityNodeData(pc, routeMap([pc], "mc"), "d")!.data).toMatchObject({ portraitUrl: null, sheetUrl: null, active: null });
  });
});

describe("party scoping", () => {
  const meta: ExportMeta = {
    campaign: "Camp A",
    slug: "alpha",
    party: "Alpha",
    summary: "The campaign.",
    latestSession: "camp-a-s1-start",
    exportedAt: "2026-11-29T00:00:00.000Z",
  };

  it("builds party paths", () => {
    expect(partyPath("alpha")).toBe("/alpha/");
    expect(partyPath("alpha", "sessions", "camp-a-s1-start")).toBe("/alpha/sessions/camp-a-s1-start");
    expect(entityPath("alpha", "npc", "yor")).toBe("/alpha/npcs/yor");
  });

  it("leaves a link to another party's entity as plain text", () => {
    const alphaPaths = routeMap([entity({ slug: "yor" })], "alpha");
    expect(rewriteEntityLinks("[Ann](entity:ann) met [Yor](entity:yor)", alphaPaths)).toBe("Ann met [Yor](/alpha/npcs/yor)");
  });

  it("maps meta to a Party node, falling back to the campaign summary", () => {
    expect(partyNodeData({ ...meta, partySlug: "alpha", partySummary: "" }).summary).toBe(meta.summary);
    expect(partyNodeData({ ...meta, partySlug: "alpha", partySummary: "P." })).toMatchObject({
      slug: "alpha",
      name: "Alpha",
      summary: "P.",
      homeCampaign: meta.campaign,
      latestSession: "camp-a-s1-start",
    });
  });
});

describe("partySlugError", () => {
  it("accepts an export whose party slug names its folder", () => {
    expect(partySlugError({ partySlug: "alpha" }, "alpha")).toBeNull();
  });
  it("rejects a missing or mismatched party slug", () => {
    expect(partySlugError({ partySlug: null }, "alpha")).toBe('data/alpha: meta.partySlug "null" must equal the folder name');
    expect(partySlugError({ partySlug: "beta" }, "alpha")).toBe('data/alpha: meta.partySlug "beta" must equal the folder name');
  });
  it("rejects a party slug that takes a reserved root segment", () => {
    expect(partySlugError({ partySlug: "sessions" }, "sessions")).toBe('data/sessions: party slug "sessions" is a reserved root segment');
  });
});
