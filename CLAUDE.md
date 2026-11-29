# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A Gatsby 5 static site that publishes a player-facing D&D campaign compendium. Its only content input is the JSON written by the DM's vault exporter (`export.js` in github.com/Stackclash/5e-vault, `.claude/skills/vault-lint/scripts/`), committed under `data/<party-slug>/`, one folder per party. **No code here reads vault markdown**, and the site applies no visibility rule of its own: whatever the export contains is player-safe, and whatever it omits must stay off the site. If the export needs a change, it is changed in the vault repo, not patched around here.

`TODO.md` tracks the phased build-out and a **locked decisions** table. Read it before structural changes; do not re-litigate locked decisions. The plan for the move onto the export is `openspec/changes/site-reads-vault-export/`.

## Commands

Package manager is yarn (Node via mise).

- `yarn dev` — gatsby develop (cleans first via predev); GraphiQL at http://localhost:8000/___graphql. Also regenerates `src/types/gatsby-types.d.ts`.
- `yarn build` — production build (cleans first)
- `yarn serve` — serve the built site
- `yarn test` — vitest run (all tests)
- `yarn vitest run gatsby/export.test.ts` — one file; add `-t "name"` for one test
- `yarn lint` / `yarn lint:fix`
- `VAULT_DIR=../5e-vault [PARTIES="Midnight Covenant,…"] yarn export` — re-run the vault exporter (`--party`) into `data/<party-slug>/` (no-op when only `exportedAt` changed)

Tests: `gatsby/export.test.ts` (mapping, paths and link helpers), `gatsby/party-index.test.ts` and `gatsby/session-nav.test.ts` (party-scoped lookups and prev/next), `gatsby/redirects.test.ts` (the old-URL rules in `vercel.json`), and `gatsby/data-contract.test.ts` (each committed export: party slug equals its folder and is not a reserved segment, known types, every reference resolves, images exist, no raw vault syntax).

## Architecture

### Data contract (`data/<party-slug>/`, e.g. `data/midnight-covenant/`)

`entities.json` (slug, name, type, pronounced, summary, publicBody, facts[{text, session}], relationships[{type, target}], sessions[], images[], fields{}), `sessions.json` (number, slug, campaign, title, date, fcDate, fcEnd, summary, publicBody, entities[{role, target}]; in play order), `meta.json` (home campaign name, slug, party, partySlug (must equal the folder), partySummary, summary, latestSession, exportedAt, and `campaigns[{name, slug, summary, status, levelRange, firstSession, lastSession}]`: the party's campaigns in play order), `images/`. Sessions group under `CampaignPart` nodes by `campaign`; both fields are optional, so an older export still builds. Slugs are unique within one party's export only; two parties can share a slug. Session numbers restart per campaign, so sessions are referenced by slug (`<campaign>-s<n>-<title>`: entity `sessions[]`, `facts[].session`, `latestSession`) and ordered by `Session.order` (index in `sessions.json`), never by `number`; a session shown outside its campaign's group is named with its campaign (`sessionLabel`). Text links are `[text](entity:<slug>)`. Never hand-edit `data/`; it is replaced wholesale by each export.

### Pipeline

1. `gatsby-config.ts` sources `data/` as filesystem instance `export`.
2. `gatsby/node/onCreateNode.ts` refuses a folder whose `meta.partySlug` differs from its name (`partySlugError`), stamps `party` on every node (and on each fact), emits one `Party` node per export, and parses the three JSON files (not `gatsby-transformer-json`: the export's `fields` key is reserved on Gatsby nodes) and creates typed nodes via the pure mappers in `gatsby/export.ts`. Export `type` → GraphQL type and route is the single table `ENTITY_KINDS` in `src/lib/entity-types.ts`; an unknown type is skipped with a build warning. `entity:` links are rewritten to site paths at this step, against that party's entities only (`routeMap(entities, party)`). Every URL comes from `partyPath(party, …)` / `entityPath(party, type, slug)`.
3. `gatsby/node/createSchemaCustomization.ts`: `Entity` interface (all entity types) and `Location` interface (Plane, Region, Settlement, PointOfInterest, Shop), `@dontInfer`.
4. `gatsby/node/createResolvers.ts` resolves by (party, slug) through `gatsby/node/party-index.ts`, never across parties: `relationships`, `inboundRelationships`, `parentLocation`/`childrenLocations` (the `location` relationship), `appearances`, `Fact.session`, `Session.entities`, `image` (first `imagePaths` entry → `File.relativePath` in the `export` source).
5. `gatsby/node/createPages.ts` makes, per party, the party home (`party-home`) and the six list templates (`*-list.tsx`), and detail pages: `player-detail` (PCs; their nested sheet fields are flattened by `playerData` in `gatsby/export.ts`), `npc-detail`, `location-detail`, `entity-detail` (quests and lore), `session-detail` with prev/next from `sessionNav` (the party's own play order). `src/pages/index.tsx` is the party picker; pages know their party from page context, and `src/lib/party.tsx` (`useParty`) gives the nav, footer and breadcrumbs the current party. Root `gatsby-node.ts` re-exports the four APIs from `gatsby/node/`.

Rendering exported text: `src/lib/entity-text.ts` + `src/components/linked-text.tsx` (plain text, paragraphs, site links only; no HTML). Shared entity sections and GraphQL fragments (`EntityRefFields`, `EntitySectionsFields`) are in `src/components/entity-sections.tsx`.

### Sync

`.github/workflows/sync-vault-export.yaml` (daily, manual, or `repository_dispatch` `vault-updated`) checks out the vault at `vars.VAULT_REF` (default `main`), runs `yarn export` for the parties in `vars.PARTIES` (default `Midnight Covenant`), runs the contract test, and pushes `data/` to `main` when it changed.

### Frontend

React 18 + Tailwind CSS 4 (via PostCSS) + shadcn/ui (new-york style) in `src/components/ui/`. Path alias `@/*` → `src/*`. Site-wide theme (fonts, oklch colors) lives in `siteMetadata.theme` in `gatsby-config.ts`. GraphQL typegen writes to `src/types/gatsby-types.d.ts` (eslint-ignored).

### Deploy

Vercel, git-integrated, `pathPrefix: "/"`; every push to `main` (including the sync bot's) deploys. `vercel.json` 301s the pre-party root URLs (`/npcs/…` etc.) to `/midnight-covenant/…`. Both repos are public: the site filters content for players, but the vault itself is world-readable on GitHub.
