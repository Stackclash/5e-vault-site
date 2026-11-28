# Tasks

## 1. Data
- [x] 1.1 Add `yarn export` (shells out to `$VAULT_DIR/.claude/skills/vault-lint/scripts/export.js --campaign "The Hunt for Vecna" --out data`).
- [x] 1.2 Run it and commit `data/hunt-for-vecna/`.
- [x] 1.3 Contract test over `data/` (types known, all targets resolve, images exist, no raw vault syntax).

## 2. Sourcing and schema
- [x] 2.1 Replace the vault sources in `gatsby-config.ts` with one `data/` source; drop the MDX plugin.
- [x] 2.2 Rewrite `onCreateNode`: raw export nodes → typed nodes (Npc, 5 Location types, Quest, Faction, Item, Deity, Session, Campaign).
- [x] 2.3 Rewrite `createSchemaCustomization` (`Entity`, `Location`, relationships, facts, session role groups).
- [x] 2.4 Rewrite `createResolvers` (slug lookups, inverse relationships, location hierarchy, images, appearances).
- [x] 2.5 `createPages` for every type; drop the `/{campaign-slug}` page and keep `/` as the home.

## 3. Rendering
- [x] 3.1 `src/lib/entity-links.ts` + `<EntityText>`, with unit tests.
- [x] 3.2 Update NPC, location, session, quest templates; add the Lore template and list page .
- [x] 3.3 Update list pages, home, hero, overview, nav, footer.

## 4. Removal
- [x] 4.1 Delete `gatsby/extract.ts`, its test, `gatsby/__fixtures__/`, `src/entity-config.ts`, `src/lib/campaign.ts`, unused `gatsby/utils.ts` helpers, `src/templates/campaign-detail.tsx`.
- [x] 4.2 Remove the MDX packages.
- [x] 4.3 `git submodule deinit` + `git rm vault`, delete `.gitmodules`.
- [x] 4.4 Delete the GitHub Pages `deploy.yaml` (hosting is Vercel); fix `vercel.json` `installCommand`.
- [x] 4.5 Add `.github/workflows/sync-vault-export.yaml` (schedule + dispatch; export, contract test, commit `data/` when changed).

## 5. Docs and verification
- [x] 5.1 Update `CLAUDE.md`, `README.md`, and the `TODO.md` locked decisions.
- [x] 5.2 `yarn test`, `yarn lint`, `yarn build` green.
- [x] 5.3 Serve and check one page of each type; grep `public/` for `[[`, `entity:`, `INPUT[`.

## 6. Go live (DM)
- [x] 6.1 Push vault `v2` (origin/v2 = c80a8c6864).
- [ ] 6.2 DM merges vault `v2` into the vault's `main`, then this site PR is merged, then the sync workflow is run once by hand (it reads the vault's `main`).
- [ ] 6.3 Optional: add the vault-side `notify-site` workflow and `SITE_DISPATCH_TOKEN` (README).
