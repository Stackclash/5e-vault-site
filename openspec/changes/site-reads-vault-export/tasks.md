# Tasks

## 1. Data
- [ ] 1.1 Add `yarn export` (shells out to `$VAULT_DIR/.claude/skills/vault-lint/scripts/export.js --campaign "The Hunt for Vecna" --out data`).
- [ ] 1.2 Run it and commit `data/hunt-for-vecna/`.
- [ ] 1.3 Contract test over `data/` (types known, all targets resolve, images exist, no raw vault syntax).

## 2. Sourcing and schema
- [ ] 2.1 Add `gatsby-transformer-json`; replace the vault sources in `gatsby-config.ts` with one `data/` source; drop the MDX plugin.
- [ ] 2.2 Rewrite `onCreateNode`: raw export nodes → typed nodes (Npc, 5 Location types, Quest, Faction, Item, Deity, Session, Campaign).
- [ ] 2.3 Rewrite `createSchemaCustomization` (`Entity`, `Location`, relationships, facts, session role groups).
- [ ] 2.4 Rewrite `createResolvers` (slug lookups, inverse relationships, location hierarchy, images, appearances).
- [ ] 2.5 `createPages` for every type; drop the `/{campaign-slug}` page and keep `/` as the home.

## 3. Rendering
- [ ] 3.1 `src/lib/entity-links.ts` + `<EntityText>`, with unit tests.
- [ ] 3.2 Update NPC, location, session, quest templates; add the Lore template and list page (pending DM answer 2).
- [ ] 3.3 Update list pages, home, hero, overview, nav, footer.

## 4. Removal
- [ ] 4.1 Delete `gatsby/extract.ts`, its test, `gatsby/__fixtures__/`, `src/entity-config.ts`, `src/lib/campaign.ts`, unused `gatsby/utils.ts` helpers, `src/templates/campaign-detail.tsx`.
- [ ] 4.2 Remove the MDX packages.
- [ ] 4.3 `git submodule deinit` + `git rm vault`, delete `.gitmodules`.
- [ ] 4.4 Strip submodule steps and the weekly cron from `deploy.yaml`; fix `vercel.json` `installCommand`.

## 5. Docs and verification
- [ ] 5.1 Update `CLAUDE.md`, `README.md`, and the `TODO.md` locked decisions.
- [ ] 5.2 `yarn test`, `yarn lint`, `yarn build` green.
- [ ] 5.3 Serve and check one page of each type; grep `public/` for `[[`, `entity:`, `INPUT[`.
