// Pure helpers for export-vault.mjs, kept separate so they can be tested.

/** PARTIES env value → party note names, in order, without blanks or repeats. Throws on an empty list. */
export function parseParties(value) {
  const parties = [...new Set(String(value ?? "").split(",").map((p) => p.trim()).filter(Boolean))];
  if (!parties.length) throw new Error("export-vault: PARTIES names no party");
  return parties;
}

/** Records that `party` exported to data/<slug>/; throws if another party already did (one would overwrite the other). */
export function claimFolder(seen, slug, party) {
  const other = seen.get(slug);
  if (other !== undefined && other !== party) {
    throw new Error(`export-vault: "${party}" and "${other}" both export to data/${slug}/`);
  }
  seen.set(slug, party);
}
