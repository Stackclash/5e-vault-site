# TODO — Vault Compatibility & Deploy Readiness

Tracks the site's build-out. Phases 1–4 built it against the raw vault; Phase 5 moved it onto the vault exporter's JSON. Work top-to-bottom; mark items `- [x]` when completed. Each phase ends with a verification gate — don't start the next phase until the gate passes.

## Locked decisions (do not re-litigate; revisit only if the DM reopens them)

| Decision | Choice |
|---|---|
| NPC visibility | *(Changed by the DM 2026-11-28.)* The vault's `revealed` flag, as applied by the vault exporter, decides it: the site shows exactly the entities and sessions the export contains and applies no visibility rule of its own. Retires the earlier "`partyRelationships` non-empty" rule. |
| Player pages | *(Retired by the DM 2026-11-29.)* PCs are exported as `player` entities (only the sheet fields the DM approved, and only to their own party) and shown at `/<party>/players` and `/<party>/players/<slug>`, with a roster on the party home. Formerly: none in v1. |
| Campaign bible body | Never rendered — structured frontmatter/relations only. The body is spoiler-saturated. |
| Session recaps | Publish session `summary` frontmatter verbatim — recaps narrate events players lived through. |
| URL structure | Root-level routes (`/npcs/{slug}`, `/locations/{slug}`, `/sessions/{slug}`, `/quests/{slug}`, `/lore/{slug}` for factions, items and deities); single campaign makes campaign-scoped prefixes pure friction. Slugs are the exporter's (public names). *(2026-11-28: two campaigns, one party, one compendium. Root URLs still hold; campaigns group sessions, they do not prefix routes. See `openspec/changes/site-groups-sessions-by-campaign/`.)* *(2026-11-29: session numbers restart per campaign, so session slugs carry the campaign, `/sessions/<campaign>-s<n>-<title>`; still root-level. See `openspec/changes/site-per-campaign-session-numbers/`.)* *(Amended by the DM 2026-11-29: the site serves several parties. Routes are root-level within a party section, `/<party-slug>/{players,npcs,locations,quests,lore,sessions}/…`; `/` is the party picker; the old root URLs 301 to `/midnight-covenant/…` through `vercel.json`. See `openspec/changes/site-serves-multiple-parties/`.)* |
| Cross-party spoilers | *(DM 2026-11-29.)* Honor system: every party's section is public, with no access control and no separate deploys. A party can read another's section. |
| Nav entries | The Party / Locations / NPCs / Sessions / Quests / Lore, within the current party, plus All Parties. Formerly: Locations / NPCs / Sessions / Quests / Lore. *(Changed by the DM 2026-11-28: the export now publishes factions, story items and deities, so they get detail pages and a `/lore` list page; the earlier "cut Items, rename Lore → Quests" rested on there being no such data.)* |
| Hosting | *(Changed by the DM 2026-11-28.)* Vercel, git-integrated, `pathPrefix: "/"`. The GitHub Pages workflow is retired. |
| Deploy sync | *(Changed by the DM 2026-11-28.)* The `vault/` submodule is retired. The site reads only the vault exporter's JSON, committed under `data/`. `.github/workflows/sync-vault-export.yaml` refreshes it (daily, on manual dispatch, or on a `vault-updated` dispatch from the vault) and pushes to `main`; the DM can also run `yarn export` and commit. Site builds never check out the vault. |
| Placeholder images | *(Superseded 2026-11-28.)* The exporter drops `PlaceholderImage.png`; an entity with no image gets a CSS fallback card. |
| MDX bodies | *(Superseded 2026-11-28.)* No vault markdown is read at all. The only prose is the exporter's `summary`, `publicBody` (the note's `## Public` section), facts and revealed field values, rendered as plain text with `entity:` links turned into site links. |

**Caveat (surface, don't fix here):** both repos are public on GitHub (Stackclash/5e-vault, Stackclash/5e-vault-site). DM notes, `5. Mechanics/`, and `6. Resources/` are world-readable at the repo level regardless of site filtering — the site protects players from casual browsing, not from GitHub.

**Never publish:** `5. Mechanics/` (9,113 generated 5etools files) and `6. Resources/` (210 copyrighted sourcebook/module files). Since 2026-11-28 the vault exporter enforces this (only revealed entities are exported; other wikilinks become plain text) and `gatsby/data-contract.test.ts` rejects raw vault syntax in `data/`.

---

## Phase 1 — Foundation: green build against the real vault

- [x] **1.1 Init + bump the vault submodule.** `git submodule update --init vault`, then check out vault `origin/main` and commit the gitlink bump. Everything below needs the vault present.
- [x] **1.2 Fix `1. DM Stuff` → `1. DM Toolkit`** (the live vault renamed the folder). Four spots: `gatsby-config.ts` campaign + session source paths (~lines 35, 51); `src/entity-config.ts` campaign + session `includePath` (~lines 12, 20). Grep for `DM Stuff` afterward to confirm zero hits.
- [x] **1.3 Fix the session filename regex** in `gatsby/node/onCreateNode.ts` (~line 32): `/S(\d+) ([\w\s]+)/` → `/^S(\d+)\s+(.+)$/`. The current one truncates apostrophe titles (`S32 Into the Lion's Den` → "Into the Lion").
- [x] **1.4 Fix session↔campaign linkage** in `gatsby/node/createResolvers.ts`. Session journals link `campaign:` frontmatter, not `party:` — the current resolvers match on `fm.party` and silently attach nothing. Change: `Session.campaign` resolves `extractWikilinkName(fm.campaign)` against campaign names; `Campaign.sessions` filters sessions by their `fm.campaign`; `Session.party` resolves session → campaign → campaign's `fm.party`.
- [x] **1.5 Null-guard `partyRelationships`** in the `Campaign.npcs` resolver (`createResolvers.ts` ~line 103): `frontmatter?.partyRelationships?.[partyName]`. Real NPC notes have `partyRelationships:` null — currently a TypeError.
- [x] **1.6 Remove the stray `import { resolve } from "node:dns"`** (`createResolvers.ts` line 3).
- [x] **1.7 Relax `Campaign.world!` / `Campaign.party!` to nullable** in `gatsby/node/createSchemaCustomization.ts`; add a `reporter.warn` in `createPages.ts` when a campaign is missing world/party. An Obsidian typo shouldn't be a whole-build failure.
- [x] **1.8 Drop `?__contentFilePath` from `gatsby/node/createPages.ts`** (and the now-unneeded `parent { ... contentFilePath }` query bits). The template never renders MDX children; this removes the only MDX compile in the build — including of the spoiler-laden campaign bible.
- [x] **1.9 Apply the met-NPCs filter** in `src/entity-config.ts` using the existing (unused) `filter` hook on the NPC entity: include only if frontmatter `partyRelationships` is a non-empty map. *DM data-hygiene note: met NPCs without a `partyRelationships` entry in the vault won't appear on the site.*
- [x] **1.10 GATE: `yarn build` green.** Verify counts via GraphiQL (`gatsby develop`): 1 Campaign, 1 Party, 1 World, ~44 Sessions, 5 Settlements, 2 Regions, ~18 PointOfInterest, 5 Shops, 2 Quests, NPCs = only met ones. Confirm index dashboard notes (`NPCs.md`, `Settlements.md`, `Session Journals.md`) are excluded; if any leaks in, add an `excludePath`.

## Phase 2 — Content pipeline: player-safe extraction

Frontmatter-first, plus allowlisted body sections extracted into plain string fields at `onCreateNode` time. DM safety comes from only extracting what's known safe.

- [x] **2.1 Create `gatsby/extract.ts`** with pure, testable helpers:
  - `reduceWikilinks(text)` — `[[path|alias]]` → `alias`, `[[Name]]` → `Name` (v1: reduce ALL wikilinks to plain text; cross-linking published entities is a later enhancement — this is what neutralizes Mechanics/Resources links).
  - `extractSection(body, heading)` — text between a `## Heading` and the next same-or-higher heading.
  - `extractCallout(body, calloutId)` — dedented text of a `> [!info|bg-c-purple]- Overview`-style callout.
  - `cleanProse(text)` — strip Meta Bind lines (`INPUT[...]`/`VIEW[...]`/`BUTTON[...]`), inline DQL (`` `=...` ``), code fences, `%%` comments; collapse blank lines; return `null` if empty or "TBD".
  - `normalizeImagePath(p)` — backslashes → forward slashes; `z_Assets/PlaceholderImage.png` → null.
  - `parseSessionFilename(fileName)` — pulled out of `onCreateNode.ts` so the apostrophe-title regex fix (Phase 1) has one testable source of truth.
- [x] **2.2 Extend `gatsby/node/onCreateNode.ts` per entity** (all plain strings/lists):
  - **Npc** (frontmatter only — never touch NPC body; `## Secrets`/`## Stats`/`## DM Notes` live there): `race` (wikilink-reduced), `gender`, `age`, `alignment`, `condition`, `occupation`, `personality`, `ideal`, `bond`, `flaw`, `goals`, `likes`, `dislikes`, `aliases`, `images`. (`goals` is inconsistent in the real vault — sometimes a folded scalar, sometimes a one-item list — normalized to a joined string.)
  - **Settlement/Region/PointOfInterest/Shop/World**: `overview` = `cleanProse(extractCallout(body, "Overview"))`, `history` = `cleanProse(extractSection(body, "History"))`, plus normalized `images[]`. Nullable — many are TBD stubs.
  - **Quest**: `description`, `steps[]` (`{text, completed}` per party) and `questNpcs[]` (`{name (reduced), description}`) — description/step text/npc description all run through `reduceWikilinks` (real quest notes do embed NPC wikilinks in prose).
  - **Session**: run `summary` through `reduceWikilinks`.
  - **Campaign**: structured fields only, no body extraction.
- [x] **2.3 Extend schema + resolvers** (`createSchemaCustomization.ts`, `createResolvers.ts`) for the new fields and types (`QuestStep`, `QuestStepCompletion`, `QuestNpc`); `overview`/`history`/`images`/`image` added to the `Location` interface and all five implementors.
- [x] **2.4 Image pipeline.** Added `gatsby-plugin-image` + `gatsby-plugin-sharp` + `gatsby-transformer-sharp` (installed + registered). Sourced `vault/z_Assets` as a new `assets` filesystem instance (ignoring `**/Music/**`, `**/Weather/**`, `**/*.json`). NPC portraits under `vault/4. World Almanac/NPCs/img` needed no new source — the existing `npc` source is rooted one level up and already covers it recursively; a dedicated `npcPortraits` source was tried and found to be silently deduped by Gatsby (same absolute paths, first source wins), so it was removed. Added `image: File` resolvers on Npc and all Location types, matching the first normalized `images[]` entry to a File node by `(sourceInstanceName, relativePath)`.
- [x] **2.5 (Optional) Unit tests for `gatsby/extract.ts`** — vitest devDependency, fixtures copied from real vault notes (Thornmere for Overview/History, The Wizard of Wines for the un-prefixed "TBD" stub quirk, Adrian Martikov for NPC wikilink fields, S32's apostrophe title). 25 tests, all passing.
- [x] **2.6 GATE:** `yarn build` green; vitest green; GraphiQL spot-checks confirm Thornmere's `overview`/`history` are non-null real prose, NPC `race` has no `[[`, the Npc/Location `image` resolver finds real File nodes, and a full sweep across every extracted field on every Npc/Location/Quest/Session node found zero occurrences of `[[`, `INPUT[`, or `DM Notes` (one real leak was found and fixed: `Quest.description`/`steps[].text`/`questNpcs[].description` weren't wikilink-reduced).

## Phase 3 — Pages & UI: real data everywhere

- [x] **3.1 `src/pages/index.tsx`** — home page rendering the single campaign's content (hero + preview sections). Keep the generated `/{campaign-slug}` page too. **`src/pages/404.tsx`** — simple themed not-found page.
- [x] **3.2 Detail templates + generation loops** in `gatsby/node/createPages.ts` (no `__contentFilePath` anywhere):
  - `src/templates/npc-detail.tsx` — portrait (GatsbyImage or CSS fallback), race/age/alignment/occupation, personality/ideal/bond/flaw, party relationship badge, location link.
  - `src/templates/location-detail.tsx` — one template for all Location implementors: type badge, image, overview/history, parent breadcrumb, children grid, NPCs-at-location.
  - `src/templates/session-detail.tsx` — number, title, date, full summary, locations visited, prev/next session nav (pass ids via pageContext).
  - `src/templates/quest-detail.tsx` — description, steps checklist (per-party completion), related NPCs, active/completed badge.
- [x] **3.3 List pages:** `src/pages/npcs.tsx`, `src/pages/locations.tsx` (grouped by type or hierarchy), `src/pages/sessions.tsx` (newest first), `src/pages/quests.tsx` (active vs completed).
- [x] **3.4 Replace hardcoded demo components with real data:**
  - `src/components/campaign-nav.tsx` — links → Locations / NPCs / Sessions / Quests (root-level hrefs; drop the `path.join(baseSlug, ...)` scheme); brand → real campaign title; drop Items, drop Lore.
  - `src/components/campaign-overview.tsx` — delete the fake "Vaeltharis" narrative; replace with data-driven cards (e.g. latest session summary, active quest count) or remove from the page.
  - `src/components/hero-section.tsx` — remove the hardcoded "Active Players: 5" stat; keep the generic hero art.
  - `src/components/home-preview-sections.tsx` — `/lore/{slug}` → `/quests/{slug}`; add missing `slug` to the locations/NPCs preview queries (currently links resolve to `/locations/undefined`); remove the commented-out Items preview.
  - `src/components/campaign-footer.tsx` — real links and title.
  - `gatsby-config.ts` `siteMetadata` — title → "The Hunt for Vecna | Campaign Compendium", real description.
- [x] **3.5 Cleanup:** remove unused demo images from `static/images` (npc-\*, location-\*, item-\*, placeholder-\*) once nothing references them.
- [x] **3.6 GATE:** `yarn build` green; click through home → each list page → one detail page of each type in `gatsby serve`; zero dead nav links; no raw `[[`, `INPUT[`, or DM-notes text visible anywhere.

## Phase 4 — Deploy (GitHub Pages)

- [x] **4.1 `.github/workflows/deploy.yaml`:** add `submodules: true` to the checkout step, then `git -C vault fetch origin && git -C vault checkout origin/main` so builds track the vault tip. Comment: a PAT/deploy key becomes required if the vault repo ever goes private.
- [x] **4.2 `gatsby-config.ts`:** add `pathPrefix: "/5e-vault-site"` — required for the workflow's `PREFIX_PATHS=true` to work; without it every asset 404s under `stackclash.github.io/5e-vault-site/`.
- [x] **4.3 Triggers:** `workflow_dispatch` + `push: branches: [main]` + weekly `schedule` (picks up vault-content drift without site commits).
- [ ] **4.4 First deploy + smoke test:** confirm repo Pages source = "GitHub Actions"; run the workflow; verify under the `/5e-vault-site/` prefix: home, one NPC, one location, one session, one quest page, images loading, 404 page.
- [x] **4.5 README.md:** replace the stub with build/dev/deploy instructions, submodule notes, and the entity/extraction architecture summary (fix the `src/entity.config.ts` → `src/entity-config.ts` reference).

## Phase 5 — Read the vault export, not the vault (DM decisions 2026-11-28)

Plan: `openspec/changes/site-reads-vault-export/`.

- [x] **5.1 Data:** `yarn export` (`scripts/export-vault.mjs`) runs the vault's `export.js` and replaces `data/hunt-for-vecna/` only when content changed (`meta.exportedAt` ignored). Export committed.
- [x] **5.2 Pipeline:** one `export` filesystem source over `data/`; `onCreateNode` parses `entities.json` / `sessions.json` / `meta.json` into typed nodes (Npc, Plane, Region, Settlement, PointOfInterest, Shop, Quest, Faction, Item, Deity, Session, Campaign). `Entity` and `Location` interfaces; relationships, inverse relationships, parent/child places, facts → sessions, and images resolved by slug.
- [x] **5.3 Pages:** NPC, location, quest/lore, session templates and list pages rebuilt on the export's fields; new `/lore` list; `entity:` links rendered as site links.
- [x] **5.4 Removed:** `vault/` submodule, MDX plugins, `gatsby/extract.ts` + vault fixtures, `src/entity-config.ts`, quest status logic, campaign page, GitHub Pages workflow.
- [x] **5.5 Automation:** `.github/workflows/sync-vault-export.yaml`.
- [ ] **5.6 Go live, in this order:** (1) DM merges vault `v2` (pushed, `c80a8c6864`, has `export.js`) into the vault's `main`; (2) merge this site PR; (3) run the "Sync vault export" workflow once by hand. It reads the vault's `main`; no `VAULT_REF` override needed. Optionally add the vault-side dispatch (README).

