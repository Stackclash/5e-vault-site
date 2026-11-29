import { describe, expect, it } from "vitest";
import { indexByParty, inParty } from "./node/party-index";

const nodes = [
  { party: "alpha", slug: "yor", name: "Yor A" },
  { party: "beta", slug: "yor", name: "Yor B" },
];

describe("party index", () => {
  it("finds by party and slug", () => {
    const find = indexByParty(nodes);
    expect(find("alpha", "yor")?.name).toBe("Yor A");
    expect(find("beta", "yor")?.name).toBe("Yor B");
    expect(find("gamma", "yor")).toBeUndefined();
  });

  it("filters to one party", () => {
    expect(inParty(nodes, "beta").map((n) => n.name)).toEqual(["Yor B"]);
  });
});
