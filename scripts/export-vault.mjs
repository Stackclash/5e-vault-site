#!/usr/bin/env node
// Refreshes data/ from the vault's site exporter. The site never reads vault files itself:
// this only runs the vault's own export.js and copies its output in.
//
// Usage: VAULT_DIR=../5e-vault [PARTIES="Midnight Covenant,Other Party"] node scripts/export-vault.mjs
// One export per party, into data/<party site_slug>/. Prints "changed" or "unchanged" as its last line.
// meta.exportedAt alone never counts as a change.
import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { claimFolder, parseParties } from "./export-vault-lib.mjs";

let PARTIES;
try {
  PARTIES = parseParties(process.env.PARTIES ?? "Midnight Covenant");
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
const siteRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const vaultDir = path.resolve(process.env.VAULT_DIR ?? path.join(siteRoot, "..", "5e-vault"));
const exporter = path.join(vaultDir, ".claude/skills/vault-lint/scripts/export.js");
const dataDir = path.join(siteRoot, "data");

if (!fs.existsSync(exporter)) {
  console.error(`export-vault: exporter not found at ${exporter} (set VAULT_DIR)`);
  process.exit(1);
}

function fingerprint(dir) {
  if (!fs.existsSync(dir)) return null;
  const out = {};
  const walk = (d) => {
    for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
      const abs = path.join(d, entry.name);
      if (entry.isDirectory()) { walk(abs); continue; }
      const rel = path.relative(dir, abs);
      let bytes = fs.readFileSync(abs);
      if (rel === "meta.json") {
        const meta = JSON.parse(bytes.toString("utf8"));
        delete meta.exportedAt;
        bytes = Buffer.from(JSON.stringify(meta));
      }
      out[rel] = crypto.createHash("sha256").update(bytes).digest("hex");
    }
  };
  walk(dir);
  return JSON.stringify(Object.keys(out).sort().map((k) => [k, out[k]]));
}

let changed = false;
const exported = new Map(); // folder slug → party name
for (const party of PARTIES) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "vault-export-"));
  const run = spawnSync(process.execPath, [exporter, "--party", party, "--out", tmp], { cwd: vaultDir, stdio: "inherit" });
  if (run.status !== 0) process.exit(run.status ?? 1);

  const written = fs.readdirSync(tmp);
  if (written.length !== 1) {
    console.error(`export-vault: expected one folder for "${party}", got ${written.length}`);
    process.exit(1);
  }
  const slug = written[0];
  const fresh = path.join(tmp, slug);
  const dest = path.join(dataDir, slug);
  try {
    claimFolder(exported, slug, party);
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
  if (fingerprint(fresh) !== fingerprint(dest)) {
    fs.rmSync(dest, { recursive: true, force: true });
    fs.mkdirSync(dataDir, { recursive: true });
    fs.cpSync(fresh, dest, { recursive: true });
    changed = true;
  }
  fs.rmSync(tmp, { recursive: true, force: true });
}

// One-time migration (2026-11-29): the export moved from the campaign-named folder to the party's.
const legacy = path.join(dataDir, "hunt-for-vecna");
if (!exported.has("hunt-for-vecna") && fs.existsSync(legacy)) {
  fs.rmSync(legacy, { recursive: true, force: true });
  changed = true;
}

console.log(changed ? "changed" : "unchanged");
