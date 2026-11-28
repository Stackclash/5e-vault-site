## Why

The DM split the vault's single campaign into two that share one party and one world (5e-vault `z_Extra/Vault Design/05 Campaign Split.md`): **Curse of Strahd** (S0–S34, finished) and **The Hunt for Vecna** (S35 on, active). The vault exporter now says which campaign each session belongs to. The site should show the two campaigns without splitting its single compendium: the same PCs, places and NPCs run through both.

## What Changes

**Data contract (additive; the export stays backward compatible)**
- `sessions.json`: each session gains `campaign`, the `site_slug` of its campaign (`curse-of-strahd`, `hunt-for-vecna`).
- `meta.json`: gains `campaigns: [{ name, slug, summary, status, levelRange, firstSession, lastSession }]`, ordered by first session. The top-level `campaign`/`slug`/`summary` stay the home campaign (The Hunt for Vecna), so `data/hunt-for-vecna/` keeps its path.
- Both fields are optional in the site's types: an export without them still builds, and the site then behaves as it does today.

**Schema**
- New `CampaignPart` node per `meta.campaigns` entry. `Session.campaignSlug` and resolver `Session.campaignPart`.

**Rendering**
- `/sessions`: sessions grouped under each campaign (newest campaign first), each group headed by its name, status, session range and player-safe summary, with an anchor `#<campaign slug>`.
- `/` (home): a "Campaigns" strip below the overview when there is more than one campaign, linking to each group.
- Session URLs, entity URLs, nav entries, and the home hero are unchanged.

**Locked decisions**
- URL structure (root-level routes) still holds: campaigns group sessions; they do not prefix routes. `TODO.md` records this against that row. No other locked decision changes.

## Out of scope

- The site title and description in `gatsby-config.ts` still name The Hunt for Vecna. Renaming the site is the DM's call.
- No per-campaign filtering of entities: one compendium, as before.
