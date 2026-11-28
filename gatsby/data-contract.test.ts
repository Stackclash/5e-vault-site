// Checks the committed vault export against the contract the site relies on. Runs in `yarn test`
// and in the sync workflow before a fresh export is committed.
import fs from "fs";
import path from "path";
import { describe, expect, it } from "vitest";
import { ENTITY_KINDS } from "../src/lib/entity-types";
import type { ExportEntity, ExportMeta, ExportSession } from "./export";

const dataDir = path.join(__dirname, "..", "data");
const exports = fs.existsSync(dataDir)
  ? fs.readdirSync(dataDir).filter((d) => fs.existsSync(path.join(dataDir, d, "entities.json")))
  : [];

const RAW_VAULT_SYNTAX = /\[\[|!\[\[|INPUT\[|VIEW\[|BUTTON\[|%%|```dataview|DM Notes/;

function strings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(strings);
  if (value && typeof value === "object") return Object.values(value).flatMap(strings);
  return [];
}

describe("vault export in data/", () => {
  it("has at least one export", () => {
    expect(exports.length).toBeGreaterThan(0);
  });

  for (const slug of exports) {
    const dir = path.join(dataDir, slug);
    const read = <T>(f: string): T => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
    const entities = read<ExportEntity[]>("entities.json");
    const sessions = read<ExportSession[]>("sessions.json");
    const meta = read<ExportMeta>("meta.json");
    const slugs = new Set(entities.map((e) => e.slug));
    const sessionNumbers = new Set(sessions.map((s) => s.number));

    describe(slug, () => {
      it("meta matches its folder", () => {
        expect(meta.slug).toBe(slug);
        expect(meta.campaign).toBeTruthy();
      });

      // Exports since the vault's campaign split (2026-11-28) list the party's campaigns; older ones do not.
      if (meta.campaigns) {
        const campaigns = meta.campaigns;
        it("every session belongs to a listed campaign", () => {
          const known = new Set(campaigns.map((c) => c.slug));
          expect(campaigns.length).toBe(known.size);
          expect(sessions.filter((s) => !s.campaign || !known.has(s.campaign)).map((s) => `S${s.number}: ${s.campaign}`)).toEqual([]);
        });

        it("each campaign's session range matches its sessions and ranges do not overlap", () => {
          const bad: string[] = [];
          for (const c of campaigns) {
            const nums = sessions.filter((s) => s.campaign === c.slug).map((s) => s.number);
            const first = nums.length ? Math.min(...nums) : null, last = nums.length ? Math.max(...nums) : null;
            if (first !== c.firstSession || last !== c.lastSession) bad.push(`${c.slug}: says ${c.firstSession}–${c.lastSession}, has ${first}–${last}`);
          }
          const ranged = campaigns.filter((c) => c.firstSession != null).sort((a, b) => a.firstSession! - b.firstSession!);
          for (let i = 1; i < ranged.length; i++) if (ranged[i].firstSession! <= ranged[i - 1].lastSession!) bad.push(`${ranged[i - 1].slug} overlaps ${ranged[i].slug}`);
          expect(bad).toEqual([]);
        });
      }

      it("every entity has a known type and a unique slug", () => {
        expect(entities.filter((e) => !ENTITY_KINDS[e.type]).map((e) => `${e.slug}: ${e.type}`)).toEqual([]);
        expect(slugs.size).toBe(entities.length);
      });

      it("every session has a unique number and slug", () => {
        expect(sessionNumbers.size).toBe(sessions.length);
        expect(new Set(sessions.map((s) => s.slug)).size).toBe(sessions.length);
      });

      it("every relationship and session entity points at an exported entity", () => {
        const dangling = [
          ...entities.flatMap((e) => e.relationships.filter((r) => !slugs.has(r.target)).map((r) => `${e.slug} → ${r.target}`)),
          ...sessions.flatMap((s) => s.entities.filter((r) => !slugs.has(r.target)).map((r) => `S${s.number} → ${r.target}`)),
        ];
        expect(dangling).toEqual([]);
      });

      it("every entity:<slug> link in text points at an exported entity", () => {
        const links = strings([entities, sessions]).flatMap((t) => [...t.matchAll(/\]\(entity:([^)]*)\)/g)].map((m) => m[1]));
        expect(links.filter((l) => !slugs.has(l))).toEqual([]);
      });

      it("every session reference points at an exported session", () => {
        const bad = entities.flatMap((e) => [
          ...e.sessions.filter((n) => !sessionNumbers.has(n)).map((n) => `${e.slug}: S${n}`),
          ...e.facts.filter((f) => f.session != null && !sessionNumbers.has(f.session)).map((f) => `${e.slug} fact: S${f.session}`),
        ]);
        expect(bad).toEqual([]);
      });

      it("every image exists", () => {
        const missing = entities.flatMap((e) => e.images).filter((img) => !fs.existsSync(path.join(dir, img)));
        expect(missing).toEqual([]);
      });

      it("contains no raw vault syntax", () => {
        const hits = strings([entities, sessions, meta]).filter((t) => RAW_VAULT_SYNTAX.test(t));
        expect(hits).toEqual([]);
      });
    });
  }
});
