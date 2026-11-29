## Why

The site is one party's compendium titled after one campaign, but the DM now runs, or will run, several campaigns for more than one party. The vault exporter already scopes everything a player may see to a single party, so a site built around a single campaign can't show a second party at all, and players can't go to one place and find their own party's campaigns. Building the site around parties fixes both and makes adding a party as simple as adding an export.

## What Changes

**Site structure**
- From: one compendium at root URLs (`/npcs/<slug>`, `/sessions/<slug>`, …) built from `data/hunt-for-vecna/`, titled "The Hunt for Vecna".
- To: `/` lists the parties; each party has a home at `/<party>/` and its own pages under that prefix (`/<party>/npcs/<slug>`, `/<party>/sessions/<slug>`, `/<party>/players/<slug>`, …), each built only from `data/<party>/`.
- Reason: what each party may see is decided per party by the exporter.
- Impact: **breaking** for URLs; the old root URLs redirect to the Midnight Covenant equivalents.

**Party home**
- A home page per party: party name and summary, roster, campaigns in play order with the active one highlighted, latest session.

**Player pages (new)**
- A page per player character, plus the roster on the party home, built from the PC records in the party's export.

**Site title**
- From: "The Hunt for Vecna | Campaign Compendium".
- To: a site-wide compendium title on `/`; each party section uses its party name.

**Locked decisions (`TODO.md`)**
- "Player pages: none in v1" is retired.
- "URL structure: root-level routes" is amended to root-level within a party prefix.
- Cross-party spoilers are accepted on an honor system (new row).

**Upstream (5e-vault exporter; not done here)**
- Required: the export's lint gate checks the party being exported (today it checks only the active campaign's party).
- Required: `meta.json` gains the party's slug and a party summary.
- Required: player characters exported as `player` entities with player-safe fields.
- Required: campaigns distinct across parties (no shared campaign folder or `site_slug`), since session numbers restart per campaign.
- Optional: `--party`, so the output directory is named after the party.

## Capabilities

### New Capabilities
- `party-sections`: one section per party, under the party's slug, built only from that party's export; party picker at `/`; party home; redirects from the old root URLs.
- `player-pages`: player character pages and a party roster, built from the export's player records.

### Modified Capabilities
<!-- None: openspec/specs/ is empty. -->

## Impact

- `gatsby/export.ts`, `gatsby/node/*`: nodes carry a party slug; slug lookups and every resolver are scoped to the party; pages are created per party; a new player node type.
- `src/pages/*.tsx` list pages move to templates created once per party; `src/pages/index.tsx` becomes the party picker; a new party-home template.
- `src/lib/entity-types.ts`, `entity:` link rewriting, nav, and footer build paths under the party prefix.
- `gatsby/data-contract.test.ts` runs once per `data/*/` directory.
- `scripts/export-vault.mjs` and `.github/workflows/sync-vault-export.yaml` export every party.
- `vercel.json` (or `createRedirect`) handles the old root URLs.
- `TODO.md`, `CLAUDE.md`.
- Depends on the upstream exporter change; the site work can't ship until the export carries the party slug.
