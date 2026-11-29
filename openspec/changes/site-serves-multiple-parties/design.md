## Context

The site reads one export, `data/hunt-for-vecna/`, written by `export.js --campaign "<name>"`. The exporter resolves the campaign's party and filters everything by it: entities by `revealed[party]`, names by `publicName[party]`, facts by `learned[party]`, fields by `reveal[party]`, sessions by `session.party`, campaigns by `campaign.party`. The output is therefore one party's view, though it is keyed and named by a campaign.

Today the site assumes one export. Slugs are looked up globally in `createResolvers.ts`, list pages in `src/pages/*.tsx` query `allNpc` and similar with no filter, routes are root-level, and the title is hardcoded in `gatsby-config.ts`. Node IDs already include `file.relativeDirectory` (`onCreateNode.ts:36`), so two exports can be sourced without ID collisions; only the lookups and routes assume one.

Both repos and the site are public. The DM accepts that one party can read another's section (honor system).

## Goals / Non-Goals

**Goals:**
- Any number of parties, each with any number of campaigns, on one site and one deploy.
- Each party's pages are built from that party's export only; nothing resolves across parties.
- Players reach their party in one click from `/`, and their party home shows all of its campaigns.
- Player character pages and a party roster.
- Existing links keep working.

**Non-Goals:**
- Access control or hiding one party from another.
- Shared world pages across parties, or any merging of exports.
- Visibility rules in the site. The export stays the only judge of what players may see.
- Exporter changes. They are specified as upstream dependencies and done in the vault repo.

## Decisions

### Party slug on every node
Every node created from `data/<dir>/` gets `party: <party slug>`, taken from `meta.party.slug` (the upstream field) and checked against `<dir>`. A directory whose `meta.json` lacks the slug fails the build with a clear error rather than guessing. *Alternative:* use the directory name alone. That's simpler, but it ties identity to a filesystem name that the export, not the site, should own.

### Scoped lookups
Resolvers look up by the pair (party, slug), never by slug alone: relationships, inbound relationships, parent and child locations, appearances, `Fact.session`, `Session.entities`, `Session.campaignPart`, and images (whose `File.relativeDirectory` must be the party's directory). One helper, `findBySlug(context, type, party, slug)`, replaces the current global lookups, so no resolver can forget the scope. *Alternative:* namespace slugs as `<party>/<slug>` in the mappers. That leaks into every link and field and makes the export's slugs harder to trace.

### Routes
`ENTITY_KINDS` keeps the per-type route segment; a single `partyPath(party, ...segments)` builds every URL. `entity:` links are rewritten at node creation with the node's own party, so linked text can only point inside its party. Party-level pages are `/<party>/`, `/<party>/npcs`, `/<party>/locations`, `/<party>/quests`, `/<party>/lore`, `/<party>/sessions`, `/<party>/players` and the matching detail pages.

### List pages become templates
`src/pages/{npcs,locations,quests,lore,sessions}.tsx` move to `src/templates/*-list.tsx`, created once per party in `createPages` with `party` in page context and `filter: { party: { eq: $party } }` in the query. `src/pages/index.tsx` becomes the party picker and `src/templates/party-home.tsx` takes the current home content. *Alternative:* Gatsby File System Route API (`{Party.slug}/npcs.tsx`). It works, but it splits page creation across two mechanisms; `createPages` already owns detail pages.

### Party and Player nodes
A `Party` node per export (slug, name, summary, campaigns via `CampaignPart`, latest session) gives the picker one query (`allParty`). A `Player` node type is added to `ENTITY_KINDS` (route `players`), with fields as the export provides them. It joins the `Entity` interface, so relationships and facts work unchanged. A player's export shape is the upstream contract; the site renders `fields{}` generically, as NPCs do now.

### Sessions: slug and play order, never number
Session numbers restart per campaign (vault `47cbcb1a9c`; site `5c1e879`), so a number identifies a session only together with its campaign. The site already keys sessions by the export's slug (`<campaign site_slug>-s<n>-<title>`) and orders them by `Session.order` (play order in `sessions.json`). Under parties this carries over: session lookups are scoped by (party, slug), prev/next walks one party's play order, and the party picker's "latest session" is each party's `meta.latestSession`. Nothing in the site may order or join sessions by `number`. Session URLs stay `/<party>/sessions/<campaign>-s<n>-<title>`. *Alternative:* `/<party>/<campaign>/s<n>-…`. It reads better but changes every session URL a second time in a week, and the campaign is already in the slug.

The exporter derives a session's campaign from its folder, and the lint checks number uniqueness per folder. Two parties running the same module therefore need distinct campaigns (notes, folders, `site_slug`s). That is a vault convention, enforced upstream (task 0.4); the site's contract test checks campaign slugs are unique within each export.

### Title and chrome
`siteMetadata.title` becomes a site-wide compendium name. The nav brand and `<title>` inside a party section use the party name. The nav links are party-relative, and a "Parties" link returns to `/`.

### Redirects
For the Midnight Covenant (the only party with published URLs), every old root URL redirects with a 301 to its `/<party>/` equivalent. *Decided 2026-11-29:* twenty-four static pattern rules in `vercel.json` (`/<base>/`, `/<base>/:path+/`, `/<base>` and `/<base>/:path*` for the six section bases; the trailing-slash forms are needed because Vercel's `:path*` does not match a trailing `/`, and Gatsby's own links end in one), not generated `createRedirect` calls. The old URL space is exactly those six bases under one party, so patterns cover every page with nothing to keep in sync. `statusCode: 301` is set explicitly, because Vercel's `permanent: true` sends 308. Browsers keep a `#fragment` across the redirect, so `/sessions#curse-of-strahd` lands on the right anchor. `gatsby/redirects.test.ts` pins the rules.

### Contract test per party
`data-contract.test.ts` iterates `data/*/` and runs each existing check within one party, then adds: `meta` carries a party slug matching the directory, and no reference resolves outside its own export.

## Risks / Trade-offs

- [The same slug in two parties resolves to the wrong one] → every lookup goes through the scoped helper; the contract test and a two-party fixture test prove that no lookup crosses parties.
- [The upstream export ships later than the site work] → build on a branch against a hand-made two-party fixture, and hold the merge until the real per-party export lands. There is no fallback that infers the party slug.
- [Breaking URLs] → generated redirects, and a check that each old detail path redirects. Session URLs already changed once with the renumbering (`/sessions/s35-…` → `/sessions/hunt-for-vecna-s1-…`, no redirects). This change redirects only the current URLs; the older ones stay broken unless the DM wants a number map added.
- [A second party's export skips its spoiler lint] → today the lint runs for the active campaign's party only. Task 0.1 is a hard prerequisite: no second party's export lands in `data/` before it.
- [Two parties run the same module and share a campaign folder] → distinct campaigns per party (task 0.4); lint catches a shared name or `site_slug`.
- [Spoilers across parties] → accepted by the DM; recorded in `TODO.md`.
- [Player fields expose DM material] → the site shows only what the export contains; the player-safe rule lives in the exporter's lint and export, as for NPCs.
- [Build time grows with each party] → each export is independent and small (~115 entities); acceptable.

## Migration Plan

1. Upstream: the exporter gains `--party`, the party slug, a party summary and player records. Its first per-party export writes `data/midnight-covenant/`.
2. Site: land this change against that export, and delete `data/hunt-for-vecna/` in the same commit.
3. The sync workflow exports every party with `site_slug` set.
4. Deploy; check the redirects on the preview deploy before merging to `main`.
5. Rollback: revert the merge commit; the old export directory comes back with it.

## Open Questions

- Which PC fields are player-safe is decided upstream.
- Whether one PC can belong to two parties: assumed no.
- Whether `/` should redirect while there is only one party: no; the picker shows from day one.
