# Tasks

## 1. Contract and schema
- [x] 1.1 `gatsby/export.ts`: `ExportSession.campaign?`, `ExportCampaign`, `ExportMeta.campaigns?`; `sessionNodeData` passes `campaignSlug`; `campaignPartNodeData`.
- [x] 1.2 `onCreateNode`: one `CampaignPart` node per `meta.campaigns` entry.
- [x] 1.3 `createSchemaCustomization`: `CampaignPart`; `Session.campaignSlug`, `Session.campaignPart`.
- [x] 1.4 `createResolvers`: `Session.campaignPart` by slug.

## 2. Rendering
- [x] 2.1 `/sessions` grouped by campaign, newest first, with anchors; flat list when the export has no campaigns.
- [x] 2.2 Home: campaigns strip when there is more than one campaign.

## 3. Tests and docs
- [x] 3.1 `data-contract.test.ts`: when `meta.campaigns` exists, every session names a listed campaign, every listed campaign with a session range has sessions, and ranges do not overlap.
- [x] 3.2 `export.test.ts`: mappers for `campaignSlug` and `CampaignPart`.
- [x] 3.3 `TODO.md` URL-decision note; `CLAUDE.md` data-contract line.
- [x] 3.4 Refresh `data/` from the vault export that carries campaigns.

## 4. Verify
- [x] 4.1 `yarn test`, `yarn lint`, `yarn build`.
- [x] 4.2 `yarn dev`: `/sessions` shows two groups (S0–S34, S35–S49); `/sessions/s12-…` and `/sessions/s46-…` resolve at their old URLs; home strip links to both groups.
