import { describe, expect, it } from "vitest";
// @ts-expect-error -- plain ESM helper shared with scripts/export-vault.mjs
import { claimFolder, parseParties } from "../scripts/export-vault-lib.mjs";

describe("export-vault helpers", () => {
  it("parses PARTIES, dropping blanks and repeats", () => {
    expect(parseParties(" Midnight Covenant, ,Other,Midnight Covenant ")).toEqual(["Midnight Covenant", "Other"]);
  });

  it("refuses an empty party list", () => {
    expect(() => parseParties(" , ")).toThrow("PARTIES names no party");
  });

  it("refuses two parties exporting to one folder", () => {
    const seen = new Map<string, string>();
    claimFolder(seen, "alpha", "Alpha");
    expect(() => claimFolder(seen, "alpha", "Beta")).toThrow('"Beta" and "Alpha" both export to data/alpha/');
  });
});
