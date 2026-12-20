#!/usr/bin/env node

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SELF_REL = "scripts/check-privacy.mjs";
const LOCAL_BLOCKLIST_PATH = path.join(REPO_ROOT, ".privacy-blocklist.local.txt");

const RULES = [
  {
    name: "Local absolute user path",
    pattern: /\/Users\/[A-Za-z0-9._-]+|\/home\/[A-Za-z0-9._-]+/g,
  },
  {
    name: "Suspected plaintext secret or credential",
    pattern: /X-Member-Key|ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|sk-[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}/g,
  },
  {
    name: "Real-range mobile number (use 138000000xx placeholder)",
    pattern: /(?<!\d)1[3-9]\d{9}(?!\d)/g,
    allow: (value) => /^138000000\d\d$/.test(value),
  },
  {
    name: "Real-range 18-char unified social credit code (use 91000000TEST/DEMO placeholder)",
    pattern: /\b9[0-9][0-9A-Z]{16}\b/g,
    allow: (value) => /^91000000(TEST|DEMO)[0-9A-Z]{6}$/.test(value),
  },
  {
    name: "Non-placeholder email address",
    pattern: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g,
    allow: (value) =>
      /@(example\.com|company\.com|users\.noreply\.github\.com)$/i.test(value) ||
      /semi-ui@\d+\.\d+\.\d+\.patch$/i.test(value),
  },
];

function loadLocalBlocklistRules() {
  if (!fs.existsSync(LOCAL_BLOCKLIST_PATH)) return [];
  const terms = fs
    .readFileSync(LOCAL_BLOCKLIST_PATH, "utf8")
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("#"));
  if (terms.length === 0) return [];
  const escaped = terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  return [
    {
      name: "Local private blocklist term",
      pattern: new RegExp(escaped.join("|"), "gi"),
    },
  ];
}

function listTrackedAndWorkingFiles() {
  const out = execFileSync(
    "git",
    ["-C", REPO_ROOT, "ls-files", "--cached", "--others", "--exclude-standard"],
    { encoding: "utf8" },
  );
  return out
    .split("\n")
    .map((line) => line.trim())
    .filter((rel) => rel && rel !== SELF_REL && fs.existsSync(path.join(REPO_ROOT, rel)));
}

function checkGitAuthorEmail() {
  try {
    const email = execFileSync("git", ["-C", REPO_ROOT, "config", "user.email"], {
      encoding: "utf8",
    }).trim();
    if (email && !email.endsWith("@users.noreply.github.com")) {
      return `git user.email is "${email}"; public repo requires *@users.noreply.github.com`;
    }
  } catch {
    // ignore if unset
  }
  return null;
}

function main() {
  const allRules = [...RULES, ...loadLocalBlocklistRules()];
  const violations = [];
  const files = listTrackedAndWorkingFiles();

  for (const rel of files) {
    const abs = path.join(REPO_ROOT, rel);
    let content;
    try {
      content = fs.readFileSync(abs, "utf8");
    } catch {
      continue;
    }
    const lines = content.split("\n");
    for (let idx = 0; idx < lines.length; idx += 1) {
      const line = lines[idx];
      for (const rule of allRules) {
        rule.pattern.lastIndex = 0;
        let match;
        while ((match = rule.pattern.exec(line)) !== null) {
          const val = match[0];
          if (rule.allow?.(val)) continue;
          violations.push(`${rel}:${idx + 1} [${rule.name}] -> ${val}`);
        }
      }
    }
  }

  const emailWarning = checkGitAuthorEmail();
  if (emailWarning) {
    violations.push(`git config -> ${emailWarning}`);
  }

  if (violations.length > 0) {
    console.error(`[omni-ui-kit privacy check] Found ${violations.length} violation(s):`);
    for (const item of violations.slice(0, 50)) {
      console.error(`  - ${item}`);
    }
    if (violations.length > 50) {
      console.error(`  ... (${violations.length - 50} more omitted)`);
    }
    process.exit(1);
  }

  console.log(`[omni-ui-kit privacy check] Scanned ${files.length} files cleanly (0 violations).`);
}

main();
