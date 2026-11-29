## 0. Upstream (5e-vault exporter; tracked here, done in the vault repo)

Already in place, no change needed: content is filtered per party (`revealed`, `publicName`, `learned`, `reveal`, `session.party`), and every campaign of the party is exported. Session numbers restart per campaign (vault `47cbcb1a9c`), sessions are referenced by slug `<campaign site_slug>-s<n>-<title>`, `meta.latestSession` is a slug, and sessions and campaigns are in play-date order. The site already follows this (`5c1e879`).

- [x] 0.1 **Lint per exported party (safety, required).** `export.js` gates on `lint.js`, but the lint's party comes from `config.active_campaign` (`vaultModel.js:96-98`), so the spoiler checks (`public-text-links-unrevealed`, `revealed-no-summary`, `learned-*`) never run for any other party. The lint takes the party being exported, or checks every party, and the exporter passes it.
- [x] 0.2 **Player characters (required for player pages).** Export `player` notes of the party as entities of type `player`, carrying only player-safe fields, with a rule and lint for which fields those are. `lint.js:23` treats players as always revealed; decide whether that still holds once they're published.
- [x] 0.3 **Party identity (required).** `meta.json` gains `partySlug` and `partySummary`, from the party note's `site_slug` and `summary`. `meta.party` stays the name, so the change is additive and the current site keeps building.
- [x] 0.4 **Campaigns are distinct across parties (convention plus lint).** Numbering uniqueness is keyed on the campaign folder name (`lint.js`, `s.campaign|number`), and a session's campaign is its folder. Two parties running the same module therefore need distinct campaign notes, folders and `site_slug`s (e.g. "Curse of Strahd (<party>)"). Lint: campaign names and `site_slug`s are unique, and every journal in a campaign folder has that campaign's party.
- [x] 0.5 (Cleanup, optional) `export.js --party "<name>"`, writing `data/<party slug>/`. `--campaign` already exports the whole party; this only stops the output directory being named after whichever campaign was passed.
- [x] 0.6 First per-party export committed here as `data/midnight-covenant/`, replacing `data/hunt-for-vecna/`.

Status (2026-11-29): 0.1–0.5 are implemented, uncommitted, on 5e-vault branch `site-multiparty` (worktree `../5e-vault-multiparty`). They're checked against the real vault (lint output identical; the export adds the 7 PCs and 2 learned relationships to PCs) and against a two-party fixture (the old lint misses both planted leaks; the new one catches them). Still open in the vault: the DM sets `site_slug` and `summary` on `Midnight Covenant.md`.

**Merge order.** The export now emits entities of type `player`, which this site doesn't know: the contract test fails on unknown types, so the daily sync would stop pushing (it fails safe, without breaking the site). Before the vault branch merges to `main`, add `player` to `ENTITY_KINDS` here (task 2.3, at minimum with a detail route), or merge both together.

## 1. Fixture and contract

- [x] 1.1 Two-party test fixture (`gatsby/__fixtures__/`): the same entity slug in both parties under different names and facts, and both parties having an S1 in their own campaigns.
- [x] 1.2 `gatsby/export.ts`: `ExportMeta.party` object, `ExportEntity` type `player`; mappers stamp `party` on every node; `entity:` links rewritten with the node's party prefix.
- [x] 1.3 `data-contract.test.ts`: iterate `data/*/`; party slug equals directory; every reference resolves within its own export.
- [x] 1.4 Decide how Vercel serves 301s (Gatsby adapter vs a generated `vercel.json`), and record the choice in `design.md`.

## 2. Schema and resolvers

- [x] 2.1 `onCreateNode`: `party` field on all nodes; one `Party` node per export; fail on missing or mismatched party slug.
- [x] 2.2 `createSchemaCustomization`: `party` on `Entity`, `Session`, `CampaignPart`; `Party` type; `Player` type in the `Entity` interface.
- [x] 2.3 `ENTITY_KINDS`: add `player` → `Player`, route `players`; add a `partyPath()` helper.
- [x] 2.4 `createResolvers`: a scoped `findBySlug(party, slug)` helper; every resolver uses it, including image lookup by party directory.
- [x] 2.5 Fixture test: no resolver returns a node from the other party.

## 3. Pages

- [x] 3.1 `createPages`: detail pages under `/<party>/…`; session prev/next in the party's play order (`Session.order`), never by number, and never crossing into another party.
- [x] 3.2 Move the list pages (`npcs`, `locations`, `quests`, `lore`, `sessions`) to templates created per party, with a `party` filter.
- [x] 3.3 `src/templates/party-home.tsx`: party name and summary, roster, campaigns strip (active marked), latest session.
- [x] 3.4 `src/pages/index.tsx`: party picker from `allParty`.
- [x] 3.5 `src/templates/player-detail.tsx` and `/<party>/players` list; roster hidden when a party has no players.
- [x] 3.6 Nav and footer: party-relative links, party name as brand, "Parties" link to `/`; `siteMetadata.title` becomes the site-wide compendium name.

## 4. Redirects and sync

- [x] 4.1 Generate 301 redirects from every current root URL to `/midnight-covenant/…`, sessions included (`/sessions/hunt-for-vecna-s1-…` → `/midnight-covenant/sessions/hunt-for-vecna-s1-…`). The pre-`5c1e879` session URLs (`/sessions/s35-…`) already broke with the renumbering and are out of scope.
- [x] 4.2 `scripts/export-vault.mjs` and `sync-vault-export.yaml`: export every party with a `site_slug`; contract test over all directories.

## 5. Docs

- [x] 5.1 `TODO.md` locked decisions: retire "no player pages", amend "URL structure", add "cross-party spoilers: honor system".
- [x] 5.2 `CLAUDE.md`: data contract and pipeline for per-party exports.

## 6. Verify

- [x] 6.1 `yarn test`, `yarn lint`, `yarn build`.
- [x] 6.2 `yarn dev` with the fixture: two sections, the same slug resolving per party, the picker, the party home, the roster.
- [x] 6.3 Preview deploy: a sample of old URLs (list, NPC, location, session) return 301 to the new paths. *(2026-11-29, PR #7 preview: 14 URLs, with and without trailing slash, land on `/midnight-covenant/…`; `/` and section URLs are not redirected. The status code is not readable through Vercel deployment protection; `vercel.json` sets 301 and `redirects.test.ts` pins it.)*
