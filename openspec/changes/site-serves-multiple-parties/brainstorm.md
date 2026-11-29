## Design Summary

The site becomes a set of party sections, one per party, built from that party's own vault export. The root `/` lists the parties. Each party has a home at `/<party>/` (party name, roster, campaigns in play order, latest session) and its own NPCs, locations, quests, lore, sessions and player characters under that prefix. Campaigns are groupings inside a party, as they are today.

The party is the unit because the vault's visibility model already is: the exporter decides what to include by `revealed[party]`, `publicName[party]`, `learned[party]`, `reveal[party]` and `session.party`. Two parties in one world see different entities, under different names and slugs, with different facts. A single shared page for an entity cannot be right for both.

## Alternatives Considered

### Alternative A: One shared compendium with a party filter
- **Approach**: Merge all exports into one set of root-level entity pages and filter or badge them by party.
- **Pros**: One page per world entity; root URLs unchanged.
- **Cons**: The exports disagree on names, slugs, facts and visible fields per party, so the merged page would have to choose one party's view or combine them, and combining them leaks one party's knowledge into the other's page by default.
- **Why not chosen**: It conflicts with the vault's per-party visibility model; the site would need its own visibility rules, which `CLAUDE.md` rules out.

### Alternative B: A separate deployment per party
- **Approach**: Same codebase; each Vercel project builds one `data/<party>/` directory.
- **Pros**: No routing or schema changes in the site; parties never link to each other.
- **Cons**: One Vercel project, domain and sync job per party; nowhere to find "my party" from one address; no real privacy either, since the vault repo is public.
- **Why not chosen**: The DM accepts cross-party spoilers on an honor system, so the isolation it buys isn't needed, and it costs extra infrastructure for every new party.

### Alternative C: One site, a section per party (chosen)
- **Approach**: Source every `data/<party>/`; scope nodes, resolvers and routes by party; root page picks the party.
- **Pros**: One address and one deploy; each party's pages are exactly its export; adding a party is adding an export.
- **Cons**: Every route gains a prefix; resolvers and list pages must be party-scoped; old root URLs need redirects.
- **Why not chosen**: N/A, chosen.

## Agreed Approach

Alternative C. It matches the exporter's per-party model, keeps one deploy, and makes "find my campaign" a single click from `/`.

## Key Decisions

- **Spoilers between parties**: honor system. No access control, no separate deploys. (DM, 2026-11-29)
- **Player pages**: the locked "no player pages" decision is retired. Each party gets player character pages and a roster on its home. What a player page shows is decided by the exporter, not by the site. (DM, 2026-11-29)
- **Routes**: the locked "root-level routes" decision is amended: routes are root-level within a party, under `/<party-slug>/`.
- **Party slug**: comes from the export (the export directory name and `meta.party` slug); the site does not derive it.
- **Old URLs**: the current root-level URLs redirect to the Midnight Covenant equivalents, so existing links and bookmarks keep working.
- **Exporter work is upstream**: per-party export, party summary, party slug and player characters are changes to `export.js` in the vault repo.

## Open Questions

- Which player character fields are player-safe (name, race, class, level, portrait and D&D Beyond link look safe; backstory may hold DM material)? The exporter's player rule decides; the site renders what it gets.
- Do player characters stay per party, or can one PC appear in two parties' exports? The design assumes per party, like every other entity.
- Should `/` redirect straight to the only party while there is just one? The design shows the picker regardless, so the structure is visible from day one.
