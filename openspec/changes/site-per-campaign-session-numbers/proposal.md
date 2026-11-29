## Why

The DM renumbered the vault's sessions per campaign (5e-vault, 2026-11-29): Curse of Strahd stays S0–S34, and The Hunt for Vecna's S35–S49 became S1–S15. A session number is no longer unique across the party's campaigns, so the site can no longer find, order, or name a session by number alone.

## What Changes

**Data contract (breaking; the vault exporter changed with it)**
- `sessions.json`: `slug` is `<campaign site_slug>-s<n>-<title>` (e.g. `hunt-for-vecna-s1-the-forgotten-man-of-thornmere`). `number` restarts per campaign. The file is in play order.
- `entities.json`: `sessions[]` and `facts[].session` are session slugs, not numbers.
- `meta.json`: `latestSession` is a session slug. `campaigns[].firstSession`/`lastSession` are per-campaign numbers, so ranges can overlap; `campaigns` is in play order.

**Schema and resolvers**
- `Session.order` (index in `sessions.json`) replaces `number` for every sort. `Entity.sessionSlugs` and `Entity.sessionOrders` replace `sessionNumbers`; `Fact.sessionSlug` replaces `sessionNumber`. `appearances` and `Fact.session` resolve by slug. `Campaign.latestSession` is a string.

**Rendering**
- A session is named with its campaign wherever it appears outside its campaign's group: "Learned in The Hunt for Vecna, Session 7", the session page subtitle and title, the home page's latest and recent sessions, and the quests page. Entity pages group their session chips by campaign. Prev/next on a session page names the campaign when it crosses into another.
- "Most recently seen" orders (home, quests) use play order.

**URLs**
- Every `/sessions/<slug>` URL changes (Curse of Strahd included), because slugs now carry the campaign. Entity URLs are unchanged. The root-level route decision still holds.

## Out of scope

- Redirects from the old `/sessions/s<n>-…` URLs.
