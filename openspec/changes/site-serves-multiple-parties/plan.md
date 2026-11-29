# Site Serves Multiple Parties Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** One site with a section per party under `/<party-slug>/`, each built only from that party's export, a party picker at `/`, and permanent redirects from today's root URLs.

**Architecture:** Every node gets a `party` field (the export's `meta.partySlug`, which must equal its `data/<dir>/` name). Lookups go through per-party maps, so nothing can resolve across parties. Every URL is built by `partyPath()`. List pages and the party home become templates created once per party, and a React context gives shared chrome (nav, footer, breadcrumbs) the current party. Old URLs redirect through static pattern rules in `vercel.json`.

**Tech Stack:** Gatsby 5.13, React 18, TypeScript, vitest 4, Vercel. Node and yarn via mise (`mise exec -- yarn …`).

**Spec:** `openspec/changes/site-serves-multiple-parties/` (`design.md`, `specs/party-sections/spec.md`, `specs/player-pages/spec.md`, `tasks.md`). Upstream group 0 is done: vault `main` at `d501e26ade` has `--party`, per-party lint, PCs, and `partySlug`/`partySummary`; the site has the `player` type (`eb7cae2`).

## Global Constraints

- The site applies no visibility rule. It renders exactly what each `data/<dir>/` export contains, and never hand-edits `data/`.
- A party's slug is `meta.partySlug`. It must equal the folder name, or the build fails. The site never derives a slug from a name.
- Sessions are keyed and ordered by slug and `order` (play order), never by `number`.
- Every link inside a party section stays under `/<party>/`; `/` is the only cross-party page.
- URL shapes: `/<party>/`, `/<party>/{players,npcs,locations,quests,lore,sessions}`, `/<party>/<base>/<slug>`, `/<party>/sessions/<session-slug>`. No trailing slash in generated links, as today.
- Old root URLs return 301 to `/midnight-covenant/…`.
- Reserved root segments, which a party slug may not take: `players, npcs, locations, quests, lore, sessions, 404, dev-404-page, page-data, static`.

## Review Focus

1. **A party slug equal to a reserved root segment** (e.g. a party with `site_slug: sessions`) collides with the redirects. The contract test must reject it (Task 1).
2. **An `entity:` link whose slug exists only in another party's export** must render as plain text, not as a link into the other party (Task 2, `routeMap` test).
3. **Session prev/next at the first and last session of a party** must be `null`, never a session of another party (Task 6, `sessionNav` test).
4. **An old URL with a trailing slash or a fragment** (`/npcs/ireena-kolyana/`, `/sessions#curse-of-strahd`) must still redirect. Patterns use `:path*`, and browsers keep fragments across a 301 (Task 7 test).
5. **An export with an empty `partySummary` or no players** must still give a picker card and a party home. The card's summary falls back to the home campaign's summary, and the roster section is hidden (Task 2 `partyNodeData` test; Task 6).

---

### Task 1: Per-party export and contract

**Files:**
- Modify: `scripts/export-vault.mjs`
- Modify: `.github/workflows/sync-vault-export.yaml`
- Modify: `gatsby/export.ts` (`ExportMeta` only)
- Modify: `gatsby/data-contract.test.ts`
- Replace: `data/hunt-for-vecna/` → `data/midnight-covenant/` (by running the exporter)

**Interfaces:**
- Produces: `ExportMeta.partySlug: string | null` and `ExportMeta.partySummary: string` (both optional in the type, for older exports). Produces `RESERVED_SEGMENTS: readonly string[]`, exported from `src/lib/entity-types.ts` with the Global Constraints list.

- [ ] **Step 1: Write the failing contract checks** in `data-contract.test.ts`, inside the per-export `describe(slug)`:

```ts
it("is a party export named by its party slug", () => {
  expect(meta.partySlug).toBe(slug);
  expect(meta.party).toBeTruthy();
});
it("does not take a reserved root segment", () => {
  expect(RESERVED_SEGMENTS).not.toContain(slug);
});
```

Import `RESERVED_SEGMENTS` from `../src/lib/entity-types`. Replace the existing `expect(meta.slug).toBe(slug)` with `expect(meta.slug).toBe(meta.partySlug)`.

- [ ] **Step 2: Run** `mise exec -- yarn vitest run gatsby/data-contract.test.ts`. Expected: FAIL, because `partySlug` is null and the folder is `hunt-for-vecna`.

- [ ] **Step 3: Switch `export-vault.mjs` to parties.** `PARTIES` (env, comma-separated, default `"Midnight Covenant"`) replaces `CAMPAIGN` and `SITE_SLUG`. For each party:
  1. Run `export.js --party "<name>" --out <tmp>`.
  2. Take the one folder it wrote as the slug.
  3. Fingerprint it and replace `data/<slug>/` as today.

  Print `changed` if any party changed, else `unchanged`. Don't touch other folders under `data/`, except: delete `data/hunt-for-vecna/` when it exists and no party exported to it. That's a one-time migration line; leave a comment saying so.

- [ ] **Step 4: Workflow.** In the Export step, pass `PARTIES: ${{ vars.PARTIES || 'Midnight Covenant' }}`. Change nothing else.

- [ ] **Step 5: Run** `VAULT_DIR=../5e-vault mise exec -- yarn export`. Expected: prints `changed`, `data/midnight-covenant/` exists with `meta.partySlug == "midnight-covenant"`, and `data/hunt-for-vecna/` is gone.

- [ ] **Step 6: Add `partySlug?` and `partySummary?` to `ExportMeta`, and `RESERVED_SEGMENTS` to `entity-types.ts`. Run** `mise exec -- yarn test`. Expected: PASS.

- [ ] **Step 7: Run** `mise exec -- yarn build`. Expected: success. The site still serves root URLs, built from the renamed folder.

- [ ] **Step 8: Commit.** `git add scripts .github gatsby src/lib/entity-types.ts data && git commit -m "feat(data): export per party into data/<party-slug>/"`

### Task 2: Party-scoped paths and mappers

**Files:**
- Modify: `src/lib/entity-types.ts`
- Modify: `gatsby/export.ts`
- Test: `gatsby/export.test.ts`

**Interfaces:**
- Produces:
  - `partyPath(party: string, ...segments: string[]): string`, giving `"/midnight-covenant/sessions/x"`; with no segments, `"/midnight-covenant/"`.
  - `entityPath(party: string, entityType: string, slug: string): string | null`. This replaces the two-argument form, so every caller changes in Tasks 5–6.
  - `routeMap(entities: ExportEntity[], party: string): PathForSlug`.
  - `partyNodeData(m: ExportMeta): { slug: string; name: string; summary: string | null; homeCampaign: string; latestSession: string | null; exportedAt: string | null }`, replacing `campaignNodeData`. `summary` is `partySummary`, else the home campaign's `summary`.

- [ ] **Step 1: Write the failing tests** in `export.test.ts`. Update the existing `entityPath` and `routeMap` tests to the new signatures, and add:

```ts
expect(partyPath("alpha")).toBe("/alpha/");
expect(partyPath("alpha", "sessions", "camp-a-s1-start")).toBe("/alpha/sessions/camp-a-s1-start");
expect(entityPath("alpha", "npc", "yor")).toBe("/alpha/npcs/yor");
// cross-party link stays plain text
const alphaPaths = routeMap([entity({ slug: "yor" })], "alpha");
expect(rewriteEntityLinks("[Ann](entity:ann) met [Yor](entity:yor)", alphaPaths)).toBe("Ann met [Yor](/alpha/npcs/yor)");
expect(partyNodeData({ ...meta, partySlug: "alpha", party: "Alpha", partySummary: "" }).summary).toBe(meta.summary);
expect(partyNodeData({ ...meta, partySlug: "alpha", party: "Alpha", partySummary: "P." })).toMatchObject({ slug: "alpha", name: "Alpha", summary: "P.", homeCampaign: meta.campaign });
```

Define `meta` as a small `ExportMeta` literal at the top of the new `describe`.

- [ ] **Step 2: Run** `mise exec -- yarn vitest run gatsby/export.test.ts`. Expected: FAIL (arity and missing exports).

- [ ] **Step 3: Implement** the four functions above. `entityNodeData` and `sessionNodeData` keep their signatures; their callers pass a party-aware `PathForSlug`. Delete `campaignNodeData`.

- [ ] **Step 4: Run** the file again. Expected: PASS. `yarn build` is expected to fail from here until Task 6, because callers still use the old signatures. Only `yarn test` gates Tasks 2–5.

- [ ] **Step 5: Commit.** `git commit -am "feat: party-scoped paths and Party node mapper"`

### Task 3: Nodes and schema carry the party

**Files:**
- Modify: `gatsby/node/onCreateNode.ts`
- Modify: `gatsby/node/createSchemaCustomization.ts`

**Interfaces:**
- Consumes: `partyNodeData`, `routeMap(entities, party)` (Task 2).
- Produces: a `party: String!` field on every `Entity`, `Session` and `CampaignPart`, and a type `Party implements Node @dontInfer { slug: String!, name: String!, summary: String, homeCampaign: String!, latestSession: String, exportedAt: Date @dateformat }`. The `Campaign` type is removed.

- [ ] **Step 1: In `onCreateNode`,** read `meta.json` from `file.dir` once per file (`readPartySlug(dir): string`). If `partySlug` is missing or differs from `file.relativeDirectory`, call `reporter.panicOnBuild(\`data/${dir}: meta.partySlug "${x}" must equal the folder name\`)` and return.
  - `emit` adds `party` to every node's data. On entity nodes it also sets `party` on each element of `facts`, because the `Fact.session` resolver only sees the fact object.
  - For `meta.json`, emit one `Party` node (key `party`) in place of `Campaign`.
  - Build `routeMap` with the party.

- [ ] **Step 2: In the schema,** add `party: String!` to `ENTITY_FIELDS`, `Session`, `CampaignPart` and `Fact`. Replace `type Campaign` with `type Party`.

- [ ] **Step 3: Run** `mise exec -- yarn test`. Expected: PASS. Schema changes are covered by the Task 6 build.

- [ ] **Step 4: Commit.** `git commit -am "feat: every node carries its party; Party node replaces Campaign"`

### Task 4: Resolvers never cross parties

**Files:**
- Create: `gatsby/node/party-index.ts`
- Modify: `gatsby/node/createResolvers.ts`
- Test: `gatsby/party-index.test.ts`

**Interfaces:**
- Produces: `indexByParty<T extends { party: string; slug: string }>(nodes: Iterable<T>): (party: string, slug: string) => T | undefined`, and `inParty<T extends { party: string }>(nodes: Iterable<T>, party: string): T[]`.

- [ ] **Step 1: Write the failing test** `party-index.test.ts`:

```ts
const nodes = [{ party: "alpha", slug: "yor", name: "Yor A" }, { party: "beta", slug: "yor", name: "Yor B" }];
it("finds by party and slug", () => {
  const find = indexByParty(nodes);
  expect(find("alpha", "yor")?.name).toBe("Yor A");
  expect(find("beta", "yor")?.name).toBe("Yor B");
  expect(find("gamma", "yor")).toBeUndefined();
});
it("filters to one party", () => {
  expect(inParty(nodes, "beta").map((n) => n.name)).toEqual(["Yor B"]);
});
```

- [ ] **Step 2: Run** `mise exec -- yarn vitest run gatsby/party-index.test.ts`. Expected: FAIL (module missing).

- [ ] **Step 3: Implement both helpers.** Then rewrite every resolver in `createResolvers.ts` to look up with `source.party`:
  - by slug: `relationships`, `Session.entities`, `Fact.session` (facts carry `party` from Task 3), `appearances`, `parentLocation`, `Session.campaignPart`;
  - by filtering with `inParty`: `inboundRelationships`, `childrenLocations`.

  `image` needs no change: `imagePaths` already start with the party's folder. Remove `entitiesBySlug` and `sessionsBySlug`.

- [ ] **Step 4: Run** `mise exec -- yarn test`. Expected: PASS.

- [ ] **Step 5: Commit.** `git add gatsby && git commit -m "feat: resolvers look up within the node's party"`

### Task 5: Party context and party-relative links in shared components

**Files:**
- Create: `src/lib/party.tsx`
- Modify: `src/components/layout.tsx`, `campaign-nav.tsx`, `campaign-footer.tsx`, `page-header.tsx`, `entity-sections.tsx` (links and fragments), `entity-card.tsx`, `campaign-parts.tsx`, `campaign-overview.tsx`, `home-preview-sections.tsx`, `player-portrait.tsx` (no change expected; confirm)

**Interfaces:**
- Consumes: `partyPath`, `entityPath(party, type, slug)` (Task 2).
- Produces:
  - `PartyRef = { slug: string; name: string }` and `PartyProvider({ party: PartyRef | null, children })`.
  - `useParty(): PartyRef | null`.
  - `Layout` props become `{ title: string; party: PartyRef | null; children }`.
  - Fragment `EntityRefFields` adds `party`, and every session selection in `EntitySectionsFields` adds `party`.

- [ ] **Step 1: Implement `src/lib/party.tsx`** (React context, default `null`).

- [ ] **Step 2: Wire `Layout` and the shared components:**
  - `Layout` wraps its children in `PartyProvider`.
  - `CampaignNav`: with a party, the brand shows `party.name` and links to `partyPath(slug)`; the links are `players, locations, npcs, sessions, quests, lore` under the party, plus "All parties" → `/`. With no party, only the brand ("Campaign Compendium" → `/`).
  - `CampaignFooter`: the same links.
  - `PageHeader`: the "Home" breadcrumb goes to the party home when there is a party.
  - Every `/sessions/${…}` and `entityPath(…)` call uses the linked node's own `party`.
  - `campaign-parts.tsx` anchors: `partyPath(party, "sessions") + "#" + c.slug`.

- [ ] **Step 3: Run** `mise exec -- yarn test` and `mise exec -- npx tsc --noEmit -p .` (or `yarn lint` on `src`). Expected: tests PASS. Type errors may remain only in `src/pages` and `src/templates`, which Task 6 rewrites.

- [ ] **Step 4: Commit.** `git commit -am "feat: party context; shared components link within the party"`

### Task 6: Party pages, picker and session navigation

**Files:**
- Create: `src/templates/party-home.tsx` (from today's `src/pages/index.tsx`), `src/templates/{players,npcs,locations,quests,lore,sessions}-list.tsx` (moved from `src/pages/*.tsx`)
- Rewrite: `src/pages/index.tsx` (party picker)
- Delete: `src/pages/{players,npcs,locations,quests,lore,sessions}.tsx`
- Modify: `gatsby/node/createPages.ts`; the detail templates (`npc-detail`, `location-detail`, `entity-detail`, `session-detail`, `player-detail`); `src/pages/404.tsx`; `gatsby-config.ts` (`siteMetadata.title: "Campaign Compendium"`, description without a campaign name)
- Create: `gatsby/session-nav.ts`
- Test: `gatsby/session-nav.test.ts`

**Interfaces:**
- Consumes: everything above.
- Produces:
  - Page context: `{ party: string }` for list pages and party homes; `{ id, party }` for detail pages; `{ id, party, prev, next }` for sessions.
  - `sessionNav<T extends { party: string; order: number }>(sessions: T[]): Map<T, { prev: T | null; next: T | null }>`, which pairs each session with its neighbours in its own party's play order.

- [ ] **Step 1: Write the failing test** `session-nav.test.ts`:

```ts
const s = (party: string, order: number) => ({ party, order, slug: `${party}-${order}` });
const a0 = s("alpha", 0), a1 = s("alpha", 1), b0 = s("beta", 0);
const nav = sessionNav([b0, a1, a0]);
expect(nav.get(a0)).toEqual({ prev: null, next: a1 });
expect(nav.get(a1)).toEqual({ prev: a0, next: null });
expect(nav.get(b0)).toEqual({ prev: null, next: null });
```

- [ ] **Step 2: Run** `mise exec -- yarn vitest run gatsby/session-nav.test.ts`. Expected: FAIL. **Step 3: implement** `sessionNav` (group by `party`, sort by `order`). **Run again**: PASS.

- [ ] **Step 4: `createPages`.** Query `allParty { nodes { slug name } }` and add `party` to the entity and session queries. For each party:
  - `party-home` at `partyPath(p)`;
  - the six list templates at `partyPath(p, base)`;
  - detail pages at `entityPath(e.party, e.entityType, e.slug)`;
  - session pages at `partyPath(s.party, "sessions", s.slug)`, with `prev`/`next` from `sessionNav`.

  Every page context carries `party`.

- [ ] **Step 5: Templates.** Every list and home query takes `$party: String!` and filters `party: { eq: $party }`, plus `party(slug: { eq: $party }) { slug name summary }` for `Layout`. Detail templates also select `party` and the `Party` name for `Layout`. `party-home` shows:
  - the party name as title and `summary` as tagline;
  - a roster section (PC cards, the same card as `players-list`), hidden when the party has no players;
  - the existing overview, campaigns strip and previews.

- [ ] **Step 6: Picker** (`src/pages/index.tsx`). Query `allParty(sort: { name: ASC })` and, per party, the latest session (`allSession(sort: { order: DESC })`, taking the first of each party in the component). Render one card per party: name, `summary`, active campaign (the `CampaignPart` with `status: "active"` in that party), and latest session name, each linking to `partyPath(slug)`. `Layout` gets `party={null}`.

- [ ] **Step 7: Run** `mise exec -- yarn test && mise exec -- yarn build`. Expected: PASS, and the build output lists `/midnight-covenant/`, `/midnight-covenant/npcs/…` and `/`, with no root `/npcs`.

- [ ] **Step 8: Commit.** `git add -A src gatsby gatsby-config.ts && git commit -m "feat: party sections, party home and party picker"`

### Task 7: Redirects from the old root URLs

**Files:**
- Modify: `vercel.json`
- Test: `gatsby/redirects.test.ts`

**Interfaces:**
- Produces: `vercel.json` `redirects`, a list of `{ source, destination, statusCode: 301 }`. The spec asks for 301; Vercel's `permanent: true` would send 308.

- [ ] **Step 1: Write the failing test** `redirects.test.ts`. It reads `vercel.json`, and for each base in `["players","npcs","locations","quests","lore","sessions"]` asserts two rules exist:

```ts
{ source: `/${base}`, destination: `/midnight-covenant/${base}`, statusCode: 301 }
{ source: `/${base}/:path*`, destination: `/midnight-covenant/${base}/:path*`, statusCode: 301 }
```

It also asserts that no rule's `source` is `/` or starts with `/midnight-covenant`, and that `data/midnight-covenant/meta.json` exists (the redirect target party).

- [ ] **Step 2: Run** `mise exec -- yarn vitest run gatsby/redirects.test.ts`. Expected: FAIL.

- [ ] **Step 3: Add the 12 rules** to `vercel.json`, leaving its existing keys unchanged. **Run** the test: PASS.

- [ ] **Step 4: Record the choice** in `design.md` § Redirects: static `vercel.json` patterns, not `createRedirect`, because the old URL space is exactly six bases under one party. Check off tasks.md 1.4 and 4.1.

- [ ] **Step 5: Commit.** `git add vercel.json gatsby/redirects.test.ts openspec && git commit -m "feat: 301 the old root URLs to /midnight-covenant/"`

### Task 8: Docs and locked decisions

**Files:**
- Modify: `TODO.md`, `CLAUDE.md`, `openspec/changes/site-serves-multiple-parties/tasks.md`

- [ ] **Step 1: `TODO.md` locked decisions:**
  - amend "URL structure" to root-level routes within `/<party-slug>/`, with `/` the party picker and old root URLs redirected (DM 2026-11-29);
  - add the row "Cross-party spoilers: honor system, no access control (DM 2026-11-29)".

  The player-pages row is already retired.

- [ ] **Step 2: `CLAUDE.md`:**
  - data contract: `data/<party-slug>/`, `meta.partySlug`/`partySummary`, the `Party` node;
  - pipeline: `party` on every node, resolvers scoped by party, pages per party, `sessionNav`;
  - sync: the `PARTIES` variable;
  - deploy: the `vercel.json` redirects.

- [ ] **Step 3: Check off** the completed items in `tasks.md`. **Commit:** `git commit -am "docs: per-party site structure"`

### Task 9: Verify

- [ ] **Step 1: Run** `mise exec -- yarn test && mise exec -- yarn build`. Expected: all pass.

- [ ] **Step 2: Two-party smoke test** (local only, not committed):
  1. Copy the export to a second, throwaway party:
     ```bash
     cp -R data/midnight-covenant data/zz-test && node -e 'const f="data/zz-test/meta.json",m=require("./"+f);m.partySlug="zz-test";m.party="ZZ Test";m.slug="zz-test";require("fs").writeFileSync(f,JSON.stringify(m))'
     ```
  2. Run `yarn dev`. Check that:
     - `/` shows two cards;
     - `/zz-test/npcs/<any npc>` and `/midnight-covenant/npcs/<same>` both render, and every link on each stays under its own prefix (check with `read_page` for `href`s);
     - prev/next on the first session of each party is empty on the prev side.
  3. Then `rm -rf data/zz-test`.

- [ ] **Step 3: Preview deploy.** Push the branch and open the Vercel preview. Then `curl -sI <preview>/npcs/ireena-kolyana` should show `301` with `location: /midnight-covenant/npcs/ireena-kolyana`. Do the same for `/sessions`, `/locations/vallaki/`, and `/players/faerah-duskrane`.

- [ ] **Step 4:** Merge only after the preview checks pass. Run `openspec validate site-serves-multiple-parties`.
