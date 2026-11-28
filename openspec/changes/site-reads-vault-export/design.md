# Design: site reads the vault export

## The contract (read from a real run, vault v2 @ 846bb68099)

`node .claude/skills/vault-lint/scripts/export.js --campaign "The Hunt for Vecna" --out <dir>` writes `<dir>/hunt-for-vecna/` and deletes that folder first, so stale images never linger.

| File | Shape |
|---|---|
| `meta.json` | `{campaign, slug, party, summary, latestSession, exportedAt, counts}` |
| `entities.json` | 115 records: npc 55, place-of-interest 17, story-item 14, faction 12, settlement 6, shop 4, region 2, story-deity 2, quest 2, plane 1 |
| `sessions.json` | 50 records (S0–S49): `{number, slug, title, date, fcDate, fcEnd, summary, publicBody, entities[{role, target}]}`; roles: visited, met, encountered, found, touched |
| `images/` | 36 files named `<slug>-<n>.<ext>`, referenced as `images/<file>` |

Observed in this run: slugs are globally unique; every relationship, session-entity and `entity:` target resolves; no `[[`, `INPUT[`, `VIEW[`, `%%` or "DM Notes" anywhere; `publicBody` is empty on every record (it is the note's `## Public` section, so it can hold markdown later); `fields` holds only `npc.occupation` and `settlement.rulers`; `fact.session` can be null; places carry a `location` relationship to their parent.

## Where the data lives

`data/hunt-for-vecna/` committed to this repo. CI and Vercel cannot check out the vault any more, and a committed export makes every build reproducible from one commit. Refresh:

```
VAULT_DIR=../5e-vault yarn export   # runs the vault's export.js --out data
git add data && git commit
```

`yarn export` only shells out to the vault's script; the site never parses vault files.

## Sourcing

- `gatsby-source-filesystem` name `export`, path `data/`.
- `gatsby-transformer-json` turns `entities.json` / `sessions.json` (arrays → one node per record) into raw `ExportEntity` / `ExportSession` nodes and `meta.json` into `ExportMeta` (`typeName` option).
- `onCreateNode` maps each raw node to a typed child node, keeping today's shape (raw node → typed node): `Npc`, `Region`, `Settlement`, `PointOfInterest`, `Shop`, `Plane`, `Quest`, `Faction`, `Item`, `Deity`, `Session`, `Campaign`. A type the site does not know produces a build warning, not a silent drop.
- Image files under `data/hunt-for-vecna/images/` become `File` nodes through the same source; `image: File` resolves the first `images[]` entry by `relativePath`.

## Schema and resolvers

- `interface Entity` (name, slug, entityType, pronounced, summary, publicBody, facts, sessions, images, image, relationships, fields as JSON); `Location` extends it with `parentLocation` / `childrenLocations` derived from the `location` relationship.
- `relationships: [EntityRelationship]` → `{type, target: Entity}` resolved by slug. Inverse edges (who lists this NPC as `father`, who is `member` of this faction) are resolved too, so faction and place pages can list their people.
- `Session.entities` grouped by role into `visited`, `met`, `encountered`, `found`, `touched` (each `[Entity]`); `Entity.appearances: [Session]` from `sessions[]`.
- `Campaign` (from meta): name, slug, party, summary, latestSession.

## Rendering

- `src/lib/entity-links.ts`: pure `parseEntityText(text)` → segments `{text}` | `{text, slug}`; `entityPath(type, slug)` maps types to routes. A React `<EntityText>` renders paragraphs (blank-line split) with Gatsby `<Link>`s. Other markdown is shown as text in v1; it is empty today.
- Routes: `/npcs/{slug}`, `/locations/{slug}` (all five place types), `/quests/{slug}`, `/sessions/{slug}`, plus the new types (see open question 2).
- NPC page: portrait, pronunciation, summary, occupation, "What the party has learned" (facts, each linked to its session), relationships grouped by type, sessions they appeared in.
- Location page: as now, with summary/body/facts in place of overview/history; children and NPCs from relationships.
- Session page: date, in-world date (`fcDate`–`fcEnd`), summary with links, entity chips per role, prev/next.
- Quest page: summary, body, facts, sessions. The active/completed split goes; quests are ordered by latest session.
- Home: hero counts from the data; "The story so far" uses the latest session; campaign tagline from `meta.summary` (empty today, so hidden).

## Tests

- Unit: `parseEntityText`, `entityPath`, type mapping.
- Contract test over the committed `data/` (runs in `yarn test`): every record has a known type; every relationship, session-entity, fact session and `entity:` target resolves; every `images[]` file exists; no raw vault syntax (`[[`, `INPUT[`, `VIEW[`, `%%`). This catches an exporter change before it reaches a page.
- Build gate: `yarn build`, then check one page of each type renders from JSON.

## Open questions for the DM

1. **Hosting.** The locked decision says GitHub Pages at `/5e-vault-site`, but commits db77984 / 25a1a27 moved to Vercel with `pathPrefix: "/"`, and `deploy.yaml` still builds with `PREFIX_PATHS=true`. Which host is live? Default if unanswered: keep both configs working (strip the submodule from each), leave the table row alone, and flag it.
2. **Factions, items, deities.** The export now publishes 12 factions, 14 story items and 2 deities. The locked "cut Items (no data exists)" no longer has its reason. Default: give them detail pages and one list page, "Lore", at `/lore` (factions, items, deities grouped), and add it to the nav, so `entity:` links to them never dead-end. This changes the locked "rename Lore → Quests" nav decision, so it needs a yes.
3. **Images.** Commit the 31 MB of exported images as-is (default), or ask the vault side to downscale in `export.js` first.
