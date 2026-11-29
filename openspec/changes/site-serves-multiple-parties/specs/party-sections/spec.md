## ADDED Requirements

### Requirement: One section per party export
The site SHALL build one party section for each directory under `data/`, and each section's pages MUST be built only from that directory's export.

#### Scenario: Two exports build two sections
- **WHEN** `data/` holds `midnight-covenant/` and `second-party/`
- **THEN** the build creates pages under `/midnight-covenant/` and `/second-party/`, and no page under one prefix shows an entity, session, fact or image from the other export

#### Scenario: Export without a party slug
- **WHEN** a `data/<dir>/meta.json` carries no party slug, or the slug differs from `<dir>`
- **THEN** the build fails with an error naming the directory

### Requirement: References resolve within the party
Every reference in an export (relationships, inbound relationships, parent and child locations, appearances, fact sessions, session entities, session campaign, images, and `entity:` text links) MUST resolve only against the same party's export.

#### Scenario: Same slug in two parties
- **WHEN** both exports contain an NPC with slug `strahd-von-zarovich` under different names
- **THEN** `/midnight-covenant/npcs/strahd-von-zarovich` and `/second-party/npcs/strahd-von-zarovich` each show their own export's name, facts and relationships, and every link on each page stays under its own prefix

#### Scenario: Linked text
- **WHEN** an exported text contains `[Ireena](entity:ireena-kolyana)`
- **THEN** the rendered link targets `/<the text's party>/npcs/ireena-kolyana`

### Requirement: Party picker at the root
The page at `/` SHALL list every party with its name, summary, active campaign and latest session, each linking to the party home.

#### Scenario: Picker lists parties
- **WHEN** a visitor opens `/`
- **THEN** they see one card per party export, and choosing a card opens `/<party>/`

### Requirement: Party home
Each party SHALL have a home at `/<party>/` showing the party name and summary, the roster, the party's campaigns in play order with the active one marked, and the latest session.

#### Scenario: Party with two campaigns
- **WHEN** a visitor opens `/midnight-covenant/`
- **THEN** they see Curse of Strahd (finished) and The Hunt for Vecna (active) in play order, each linking to its group on `/midnight-covenant/sessions`

### Requirement: Party-scoped lists and navigation
The NPC, location, quest, lore, session and player lists SHALL exist under each party prefix and list only that party's records, and the site navigation inside a party section MUST link within that party and back to `/`.

#### Scenario: NPC list
- **WHEN** a visitor opens `/midnight-covenant/npcs`
- **THEN** the list holds exactly the NPCs in `data/midnight-covenant/entities.json`

### Requirement: Old root URLs redirect
Every URL the site served before this change SHALL redirect permanently to its equivalent under `/midnight-covenant/`.

#### Scenario: Old NPC link
- **WHEN** a visitor requests `/npcs/ireena-kolyana`
- **THEN** they are redirected with a 301 to `/midnight-covenant/npcs/ireena-kolyana`

#### Scenario: Old session link
- **WHEN** a visitor requests `/sessions/hunt-for-vecna-s1-the-forgotten-man-of-thornmere`
- **THEN** they are redirected with a 301 to `/midnight-covenant/sessions/hunt-for-vecna-s1-the-forgotten-man-of-thornmere`

### Requirement: Sessions are identified by slug and ordered by play
Within a party, sessions SHALL be looked up by slug and ordered by the export's play order; the site MUST NOT order, join or link sessions by session number, because numbers restart per campaign.

#### Scenario: Two campaigns each have an S1
- **WHEN** a party's export has Curse of Strahd S1 and The Hunt for Vecna S1
- **THEN** each has its own page, facts and appearances link to the right one, and prev/next follow play order across the campaign boundary

#### Scenario: Two parties each have an S1
- **WHEN** two parties' exports each contain a session numbered 1
- **THEN** each party's session pages, prev/next and latest session show only that party's sessions
