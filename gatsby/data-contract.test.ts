// Checks the committed vault export against the contract the site relies on. Runs in `yarn test`
// and in the sync workflow before a fresh export is committed.
import fs from "fs";
import path from "path";
import { describe, expect, it } from "vitest";
import { ENTITY_KINDS, RESERVED_SEGMENTS } from "../src/lib/entity-types";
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
    // Session numbers restart per campaign (vault 2026-11-29): sessions are referenced by slug.
    const sessionSlugs = new Set(sessions.map((s) => s.slug));

    describe(slug, () => {
      it("meta matches its folder", () => {
        expect(meta.slug).toBe(meta.partySlug);
        expect(meta.campaign).toBeTruthy();
      });

      it("is a party export named by its party slug", () => {
        expect(meta.partySlug).toBe(slug);
        expect(meta.party).toBeTruthy();
      });

      it("does not take a reserved root segment", () => {
        expect(RESERVED_SEGMENTS).not.toContain(slug);
      });

      // Exports since the vault's campaign split (2026-11-28) list the party's campaigns; older ones do not.
      if (meta.campaigns) {
        const campaigns = meta.campaigns;
        it("every session belongs to a listed campaign", () => {
          const known = new Set(campaigns.map((c) => c.slug));
          expect(campaigns.length).toBe(known.size);
          expect(sessions.filter((s) => !s.campaign || !known.has(s.campaign)).map((s) => `${s.slug}: ${s.campaign}`)).toEqual([]);
        });

        it("each campaign's session range matches its sessions, and numbers are unique within a campaign", () => {
          const bad: string[] = [];
          for (const c of campaigns) {
            const nums = sessions.filter((s) => s.campaign === c.slug).map((s) => s.number);
            const first = nums.length ? Math.min(...nums) : null, last = nums.length ? Math.max(...nums) : null;
            if (first !== c.firstSession || last !== c.lastSession) bad.push(`${c.slug}: says ${c.firstSession}–${c.lastSession}, has ${first}–${last}`);
            if (new Set(nums).size !== nums.length) bad.push(`${c.slug}: repeats a session number`);
          }
          expect(bad).toEqual([]);
        });

        it("campaigns are listed in play order", () => {
          const firstIndex = (c: { slug: string }) => sessions.findIndex((s) => s.campaign === c.slug);
          const played = campaigns.filter((c) => firstIndex(c) >= 0).map(firstIndex);
          expect(played).toEqual([...played].sort((a, b) => a - b));
        });
      }

      it("every entity has a known type and a unique slug", () => {
        expect(entities.filter((e) => !ENTITY_KINDS[e.type]).map((e) => `${e.slug}: ${e.type}`)).toEqual([]);
        expect(slugs.size).toBe(entities.length);
      });

      it("every session has a unique slug", () => {
        expect(sessionSlugs.size).toBe(sessions.length);
      });

      it("sessions are in play order and meta names the latest", () => {
        const dates = sessions.map((s) => s.date).filter(Boolean);
        expect(dates).toEqual([...dates].sort());
        expect(meta.latestSession).toBe(sessions.length ? sessions[sessions.length - 1].slug : null);
      });

      it("every relationship and session entity points at an exported entity", () => {
        const dangling = [
          ...entities.flatMap((e) => e.relationships.filter((r) => !slugs.has(r.target)).map((r) => `${e.slug} → ${r.target}`)),
          ...sessions.flatMap((s) => s.entities.filter((r) => !slugs.has(r.target)).map((r) => `${s.slug} → ${r.target}`)),
        ];
        expect(dangling).toEqual([]);
      });

      it("every entity:<slug> link in text points at an exported entity", () => {
        const links = strings([entities, sessions]).flatMap((t) => [...t.matchAll(/\]\(entity:([^)]*)\)/g)].map((m) => m[1]));
        expect(links.filter((l) => !slugs.has(l))).toEqual([]);
      });

      it("every session reference points at an exported session", () => {
        const bad = entities.flatMap((e) => [
          ...e.sessions.filter((s) => !sessionSlugs.has(s)).map((s) => `${e.slug}: ${s}`),
          ...e.facts.filter((f) => f.session != null && !sessionSlugs.has(f.session)).map((f) => `${e.slug} fact: ${f.session}`),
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
