## Why

The site reads the raw Obsidian vault through a git submodule and decides on its own what players may see (a `partyRelationships` rule for NPCs, allowlisted body sections for places). The vault now records player knowledge explicitly (`revealed`, `public_name`, `summary`, learned `facts`, `reveal` lists, journal `publish`) and ships `export.js`, which applies those rules and writes player-safe JSON. Two sources of truth for "what players know" will drift; the exporter is the DM's. Moving the site onto the export removes every vault-markdown reader, the submodule, and the site's own visibility rule.

## What Changes

**Data source**
- From: `vault/` submodule (pinned e90d503a) sourced folder-by-folder, parsed by `gatsby-plugin-mdx`, classified in `onCreateNode` by tag + path, prose pulled out by `gatsby/extract.ts`.
- To: committed `data/hunt-for-vecna/{entities,sessions,meta}.json` + `images/`, produced by the vault's exporter and sourced with `gatsby-source-filesystem` + `gatsby-transformer-json`. No code reads vault markdown.
- Impact: breaking for the build pipeline; DM refresh becomes "run `yarn export`, commit `data/`".

**Visibility**
- From: NPC shown if `partyRelationships` is non-empty; places/quests/sessions always shown.
- To: an entity or session appears if and only if the exporter emitted it (`revealed` / `publish: true`). The site applies no visibility rule of its own.

**Entity model** (follows the export's 10 types)
- `npc` → Npc; `region`, `settlement`, `place-of-interest`, `shop`, `plane` → Location implementors; `quest` → Quest; `faction`, `story-item`, `story-deity` → new Faction / Item / Deity types. No World, Party or Campaign entities exist in the export: Campaign comes from `meta.json`, the party is a name on it, World is dropped.
- Common fields on every entity: `name`, `slug`, `pronounced`, `summary`, `publicBody`, `facts[{text, session}]`, typed `relationships`, `sessions[]`, `images[]`, `fields{}`.
- Removed fields the export no longer carries: NPC race/gender/age/alignment/personality/ideal/bond/flaw/goals/likes/dislikes/aliases; place overview/history; quest steps/parties/questNpcs/active status.

**Links in text**
- `[text](entity:<slug>)` in summaries, bodies, facts and field values render as site links (`/npcs/…`, `/locations/…`, `/quests/…`, and the routes for the new types). Today all wikilinks are flattened to plain text.

**Removed**
- `vault/` submodule and `.gitmodules`; submodule steps in `.github/workflows/deploy.yaml` and `vercel.json`; the weekly vault-sync cron.
- `gatsby-plugin-mdx`, `gatsby-remark-obsidian`, `@mdx-js/react`; `gatsby/extract.ts`, its tests and the vault-note fixtures in `gatsby/__fixtures__/`; `src/entity-config.ts`; `src/lib/campaign.ts` quest-status logic.

## Capabilities

### New Capabilities
- `export-data-sourcing`: the site's only content input is the vault exporter's JSON contract, committed under `data/`.
- `entity-link-rendering`: `entity:` links in exported text resolve to site routes.

### Modified Capabilities
- None in `openspec/specs/` (no specs exist yet). The locked-decisions table in `TODO.md` is the de facto spec and is updated.

## Impact

- `gatsby-config.ts`, `gatsby/node/*`, `gatsby/utils.ts`, every template and list page, `home-preview-sections`, `campaign-overview`, `hero-section`.
- Dependencies: add `gatsby-transformer-json`; remove the three MDX packages.
- Repo size: `data/` adds about 31 MB of images (one PNG is 12.6 MB).
- CI/Vercel: no submodule checkout; builds are deterministic from the commit.
