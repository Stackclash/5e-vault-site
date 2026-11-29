// The site's URLs moved under /<party>/ (2026-11-29). Every old root URL 301s to the Midnight Covenant's
// section, the only party that had published URLs.
import fs from "fs";
import path from "path";
import { describe, expect, it } from "vitest";

const root = path.join(__dirname, "..");
const vercel = JSON.parse(fs.readFileSync(path.join(root, "vercel.json"), "utf8")) as {
  redirects?: { source: string; destination: string; statusCode?: number; permanent?: boolean }[];
};
const redirects = vercel.redirects ?? [];
const BASES = ["players", "npcs", "locations", "quests", "lore", "sessions"];

describe("redirects from the old root URLs", () => {
  for (const base of BASES) {
    it(`sends /${base} and everything under it to /midnight-covenant/${base}`, () => {
      expect(redirects).toContainEqual({ source: `/${base}`, destination: `/midnight-covenant/${base}`, statusCode: 301 });
      expect(redirects).toContainEqual({ source: `/${base}/:path*`, destination: `/midnight-covenant/${base}/:path*`, statusCode: 301 });
    });

    // Gatsby links with a trailing slash, and Vercel's `:path*` does not match one (seen on the PR #7 preview:
    // /npcs/ireena-kolyana/ was a 404 while /npcs/ireena-kolyana redirected).
    it(`sends /${base}/ and trailing-slash URLs under it to /midnight-covenant/${base}/`, () => {
      expect(redirects).toContainEqual({ source: `/${base}/`, destination: `/midnight-covenant/${base}/`, statusCode: 301 });
      expect(redirects).toContainEqual({ source: `/${base}/:path+/`, destination: `/midnight-covenant/${base}/:path+/`, statusCode: 301 });
    });
  }

  it("never redirects the party picker or a party section", () => {
    expect(redirects.filter((r) => r.source === "/" || r.source.startsWith("/midnight-covenant"))).toEqual([]);
  });

  it("targets a party that exists", () => {
    expect(fs.existsSync(path.join(root, "data", "midnight-covenant", "meta.json"))).toBe(true);
  });
});
