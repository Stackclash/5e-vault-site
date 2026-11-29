# Tasks

## 1. Contract and schema
- [x] 1.1 `gatsby/export.ts`: slug-typed `sessions`, `facts[].session`, `latestSession`; `sessionOrder`; `sessionNodeData` takes `order`; entities carry `sessionSlugs` and `sessionOrders`.
- [x] 1.2 `onCreateNode`: entities read `sessions.json` for play order; sessions get their index as `order`.
- [x] 1.3 `createSchemaCustomization`: `Session.order`, `Entity.sessionSlugs`/`sessionOrders`, `Fact.sessionSlug`, `Campaign.latestSession: String`.
- [x] 1.4 `createResolvers`: `appearances` and `Fact.session` by slug.

## 2. Rendering
- [x] 2.1 `createPages`, `/sessions`, home: sort by `order`.
- [x] 2.2 `sessionLabel` (campaign + number) on facts, session page, home, quests; entity session chips grouped by campaign; prev/next names the campaign across a boundary.
- [x] 2.3 `byLatestSession`/`latestSession` use `sessionOrders`.

## 3. Tests and docs
- [x] 3.1 `data-contract.test.ts`: unique slugs; numbers unique within a campaign; campaigns and sessions in play order; `latestSession` is the last session; references resolve by slug.
- [x] 3.2 `export.test.ts`: slug references, play order, `sessionLabel`.
- [x] 3.3 `TODO.md` URL-decision note; `CLAUDE.md` data-contract line.
- [x] 3.4 Refresh `data/` from the vault export with per-campaign numbers.

## 4. Verify
- [x] 4.1 `yarn test`, `tsc --noEmit` (after typegen), `yarn build`; checked Izek (both campaigns' S14/S15), HfV S1 prev/next, `/sessions`, home, and quests in the production build.
