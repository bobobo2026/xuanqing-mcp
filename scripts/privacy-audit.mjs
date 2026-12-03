#!/usr/bin/env node

/**
 * Fail-closed CI privacy & copyright firewall for xuanqing-mcp.
 * Scans tracked/public files and bundled data for forbidden private markers,
 * local filesystem paths, full-text violations, or missing CC BY-SA 4.0 citations.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const errors = [];

const FORBIDDEN_MARKERS = [
  "/Users/",
  "C:\\Users\\",
  "src.xuandu",
  "src.fourpass",
  "school.xuandu",
  "school.pending.four-pass",
  "玄都大法师",
  "四遍总结",
  "localpdf",
  "chart-archives",
  "liu-yunling",
  "ziweishuyuan",
  "sohu.com",
  ".credentials",
  "wealth-lab",
];

const IGNORE_DIRS = new Set(["node_modules", ".git"]);
const SELF_SCRIPT = path.resolve(fileURLToPath(import.meta.url));

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORE_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full);
      continue;
    }
    if (full === SELF_SCRIPT) continue;
    if (/\.(png|jpg|jpeg|webp|gif|ico|woff2?)$/iu.test(entry.name)) continue;
    const content = fs.readFileSync(full, "utf8");
    const rel = path.relative(repoRoot, full);
    for (const marker of FORBIDDEN_MARKERS) {
      if (content.includes(marker)) {
        errors.push(`FORBIDDEN_MARKER "${marker}" in ${rel}`);
      }
    }
  }
}

walk(repoRoot);

// Validate bundled classical JSONL excerpts obey short-excerpt & CC BY-SA 4.0 policy
for (const file of ["bazi-entries.jsonl", "ziwei-entries.jsonl"]) {
  const full = path.join(repoRoot, "data", file);
  const lines = fs.readFileSync(full, "utf8").split("\n").filter(Boolean);
  const seenIds = new Set();
  for (let i = 0; i < lines.length; i += 1) {
    const row = JSON.parse(lines[i]);
    if (seenIds.has(row.entry_id)) errors.push(`duplicate entry_id in ${file}: ${row.entry_id}`);
    seenIds.add(row.entry_id);
    if (!row.excerpt || [...row.excerpt].length > 180) {
      errors.push(`excerpt exceeds 180 code points in ${file}: ${row.entry_id}`);
    }
    if (row.quality?.full_text_included !== false) {
      errors.push(`full_text_included !== false in ${file}: ${row.entry_id}`);
    }
    if (row.source?.license !== "CC BY-SA 4.0") {
      errors.push(`missing CC BY-SA 4.0 license in ${file}: ${row.entry_id}`);
    }
    if (!row.source?.url || !row.source?.license_url) {
      errors.push(`missing source URL/license_url in ${file}: ${row.entry_id}`);
    }
  }
}

if (errors.length) {
  console.error(errors.map((e) => `✗ ${e}`).join("\n"));
  process.exitCode = 1;
} else {
  console.log(JSON.stringify({ ok: true, checked: "privacy_and_cc_by_sa_gates_passed" }, null, 2));
}
