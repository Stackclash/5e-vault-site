## ADDED Requirements

### Requirement: Player character pages
The site SHALL create a page at `/<party>/players/<slug>` for each player character in the party's export, and MUST show only the fields, facts, relationships and images the export provides for it.

#### Scenario: Player page renders exported fields
- **WHEN** the export contains a player character with name, race, class, level and a portrait
- **THEN** its page shows those values and the portrait, and shows nothing the export omits

#### Scenario: Export without player records
- **WHEN** a party's export contains no player characters
- **THEN** the build succeeds, no player pages are created for that party, and the roster is not shown

### Requirement: Party roster
The party home SHALL show a roster of the party's player characters, each linking to its player page.

#### Scenario: Roster links
- **WHEN** a visitor opens `/midnight-covenant/`
- **THEN** each exported player character appears in the roster and links to `/midnight-covenant/players/<slug>`

### Requirement: Players join the entity model
Player characters MUST be entities like any other: other entities' relationships to them, and `entity:` links to them, SHALL resolve to their player pages within the party.

#### Scenario: NPC related to a PC
- **WHEN** an NPC's exported relationships include a player character's slug
- **THEN** the NPC page links to that player's page under the same party
