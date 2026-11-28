# 5e Vault Site

Player-facing Gatsby 5 compendium for a D&D campaign run from an Obsidian vault ([Stackclash/5e-vault](https://github.com/Stackclash/5e-vault)).

The site never reads the vault. The vault's own site exporter decides what players know (`revealed`, `public_name`, `summary`, learned `facts`, `reveal` lists, journals with `publish: true`) and writes player-safe JSON; this repo commits that JSON under `data/` and builds from it.

## Setup

Node 22 (via mise) and Yarn 1.

```bash
yarn
yarn dev      # http://localhost:8000, GraphiQL at /___graphql
yarn build
yarn serve
yarn test
yarn lint
```

## Content: `data/`

`data/hunt-for-vecna/` is the exporter's output, unmodified:

| File | Contents |
|---|---|
| `entities.json` | Every revealed entity: `slug, name, type, pronounced, summary, publicBody, facts[{text, session}], relationships[{type, target}], sessions[], images[], fields{}` |
| `sessions.json` | Published journals: `number, slug, title, date, fcDate, fcEnd, summary, publicBody, entities[{role, target}]` |
| `meta.json` | Campaign name, party, summary, latest session, export time |
| `images/` | Entity images, named by public slug |

Links inside text are `[text](entity:<slug>)`; the build turns them into site links.

### Refreshing it

Automatically: `.github/workflows/sync-vault-export.yaml` runs daily, on manual dispatch, and on a `vault-updated` repository dispatch. It checks out the vault (branch from the repo variable `VAULT_REF`, default `main`), runs the exporter, runs `gatsby/data-contract.test.ts`, and pushes `data/` to `main` only if the export changed. Vercel deploys that push. A vault lint error stops the exporter, and a broken reference fails the contract test. In both cases nothing is committed and the live site stays as it was.

By hand, with the vault checked out next to this repo:

```bash
VAULT_DIR=../5e-vault yarn export
```

`meta.exportedAt` alone never counts as a change.

### Instant sync from the vault (optional)

To sync on every vault push instead of daily, add this workflow to the vault repo, with a secret `SITE_DISPATCH_TOKEN`: a fine-grained token for `Stackclash/5e-vault-site` with **Contents: read and write** (required by the dispatch API).

```yaml
# 5e-vault: .github/workflows/notify-site.yaml
name: Notify site
on:
  push:
    branches: [main]
jobs:
  dispatch:
    runs-on: ubuntu-latest
    steps:
      - run: |
          curl -fsS -X POST \
            -H "Authorization: Bearer ${{ secrets.SITE_DISPATCH_TOKEN }}" \
            -H "Accept: application/vnd.github+json" \
            https://api.github.com/repos/Stackclash/5e-vault-site/dispatches \
            -d '{"event_type":"vault-updated"}'
```

## Pipeline

1. `gatsby-source-filesystem` sources `data/` as the `export` instance (JSON and images).
2. `gatsby/node/onCreateNode.ts` parses the three JSON files and creates typed nodes through `gatsby/export.ts`: Npc; Plane, Region, Settlement, PointOfInterest, Shop (the `Location` interface); Quest; Faction, Item, Deity; Session; Campaign. All entity types implement `Entity`. `entity:` links are rewritten to routes here.
3. `gatsby/node/createSchemaCustomization.ts` defines the schema; `gatsby/node/createResolvers.ts` resolves relationships (both directions), parent and child places, fact sessions, appearances and images by slug.
4. `gatsby/node/createPages.ts` creates `/npcs/`, `/locations/`, `/quests/`, `/lore/` and `/sessions/` detail pages. Routes per type live in `src/lib/entity-types.ts`.

## Deploy

Vercel, git-integrated, deploying `main` with `yarn build` → `public/`.
