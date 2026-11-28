#!/usr/bin/env node
// Refreshes data/ from the vault's site exporter. The site never reads vault files itself:
// this only runs the vault's own export.js and copies its output in.
//
// Usage: VAULT_DIR=../5e-vault node scripts/export-vault.mjs
// Prints "changed" or "unchanged". meta.exportedAt alone never counts as a change.
import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const CAMPAIGN = process.env.CAMPAIGN ?? "The Hunt for Vecna";
const SITE_SLUG = process.env.SITE_SLUG ?? "hunt-for-vecna";
const siteRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const vaultDir = path.resolve(process.env.VAULT_DIR ?? path.join(siteRoot, "..", "5e-vault"));
const exporter = path.join(vaultDir, ".claude/skills/vault-lint/scripts/export.js");
const dest = path.join(siteRoot, "data", SITE_SLUG);

if (!fs.existsSync(exporter)) {
  console.error(`export-vault: exporter not found at ${exporter} (set VAULT_DIR)`);
  process.exit(1);
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "vault-export-"));
const run = spawnSync(process.execPath, [exporter, "--campaign", CAMPAIGN, "--out", tmp], {
  cwd: vaultDir,
  stdio: "inherit",
});
if (run.status !== 0) process.exit(run.status ?? 1);

const fresh = path.join(tmp, SITE_SLUG);
if (!fs.existsSync(fresh)) {
  console.error(`export-vault: exporter wrote no ${SITE_SLUG}/ folder`);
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

if (fingerprint(fresh) === fingerprint(dest)) {
  console.log("unchanged");
} else {
  fs.rmSync(dest, { recursive: true, force: true });
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.cpSync(fresh, dest, { recursive: true });
  console.log("changed");
}
fs.rmSync(tmp, { recursive: true, force: true });
