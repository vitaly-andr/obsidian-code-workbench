// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// Copyright 2026 Vitaly Andrianov. See LICENSE.

// Builds tests/unit/fixtures/i18n-en-baseline.json: for every key of the English dictionary, the
// string the plugin showed *before* translation existed, taken from the source of a git ref (default
// upstream/main) and not from the dictionary. tests/unit/i18n-baseline.test.ts then keeps `en` equal
// to it, so English users see no change.
//
// How it finds the original: it parses every .ts file of the ref with the TypeScript compiler and
// collects each string expression (a literal, a template literal, or literals joined with `+`),
// writing `${...}` as `{}`. A dictionary value must equal one of them. The few English texts the old
// code assembled at run time from several pieces are listed in COMPOSED, with the pieces.
//
// It also checks the other direction: every string expression the translation work removed from the
// source (compared with the ref) must be an English message, a fragment of one (the old code split
// long prose over several `+` lines), or an instance of a parameterised one. Anything left over is
// printed, so a UI string that was deleted without a dictionary entry cannot slip through.
//
// Run: node scripts/i18n-baseline.mjs [git-ref]

import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import ts from "typescript";

const ref = process.argv[2] ?? "upstream/main";
const git = (...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });

// English texts the pre-translation code built from pieces: key → the pieces it concatenated.
const COMPOSED = {
  "statusbar.branchDetached": ["Git branch: {}", " (detached HEAD)"],
  "statusbar.branchDirty": ["Git branch: {}", " (uncommitted changes)"],
  "statusbar.branchClean": ["Git branch: {}", " (clean)"],
};

const normalize = (text) => text.replace(/\{\w+\}/g, "{}");

// The dictionary values, read by evaluating the compiled object literal of en.ts.
function readEnglish() {
  const source = readFileSync("src/i18n/en.ts", "utf8");
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  const module = { exports: {} };
  new Function("module", "exports", js)(module, module.exports);
  return module.exports.en;
}

// Every string expression in a file, normalized.
function stringExpressions(text, fileName) {
  const sf = ts.createSourceFile(fileName, text, ts.ScriptTarget.Latest, true);
  const found = new Set();
  const evalExpr = (node) => {
    if (ts.isParenthesizedExpression(node)) return evalExpr(node.expression);
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
    if (ts.isTemplateExpression(node)) {
      return node.head.text + node.templateSpans.map((s) => "{}" + s.literal.text).join("");
    }
    if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.PlusToken) {
      const l = evalExpr(node.left);
      const r = evalExpr(node.right);
      if (l !== null && r !== null) return l + r;
    }
    return null;
  };
  const visit = (node) => {
    const value = evalExpr(node);
    if (value !== null) {
      found.add(value);
      if (!ts.isBinaryExpression(node) && !ts.isParenthesizedExpression(node) && !ts.isTemplateExpression(node)) return;
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return found;
}

const files = git("ls-tree", "-r", "--name-only", ref, "--", "main.ts", "src")
  .split("\n")
  .filter((f) => f.endsWith(".ts") && !f.startsWith("src/i18n/"));
const original = new Set();
for (const file of files) {
  for (const s of stringExpressions(git("show", `${ref}:${file}`), file)) original.add(s);
}

const english = readEnglish();
const messages = {};
const missing = [];
for (const [key, value] of Object.entries(english)) {
  const normalized = normalize(value);
  const pieces = COMPOSED[key];
  const ok = pieces ? pieces.every((p) => original.has(p)) && pieces.join("") === normalized : original.has(normalized);
  if (ok) messages[key] = normalized;
  else missing.push(key);
}
if (missing.length) {
  console.error(`English text not found in ${ref}:\n  ${missing.join("\n  ")}`);
  process.exit(1);
}

// Reverse check: literals removed from the changed files must be accounted for by the dictionary.
const changed = git("diff", "--name-only", ref, "--", "main.ts", "src")
  .split("\n")
  .filter((f) => f.endsWith(".ts") && !f.startsWith("src/i18n/"));
const values = Object.values(english).map(normalize);
const patterns = values.map((v) => new RegExp("^" + v.replace(/[.*+?^$()|[\]\\]/g, "\\$&").replace(/\{\}/g, ".+") + "$"));
let removed = 0;
const uncovered = [];
for (const file of changed) {
  const before = stringExpressions(git("show", `${ref}:${file}`), file);
  const after = stringExpressions(readFileSync(file, "utf8"), file);
  for (const text of before) {
    if (after.has(text)) continue;
    removed++;
    if (!values.some((v) => v.includes(text)) && !patterns.some((re) => re.test(text))) uncovered.push(`${file}: ${JSON.stringify(text)}`);
  }
}
if (uncovered.length) {
  console.error(`String expressions removed from the source but missing from the dictionary:\n  ${uncovered.join("\n  ")}`);
  process.exit(1);
}

mkdirSync("tests/unit/fixtures", { recursive: true });
writeFileSync(
  "tests/unit/fixtures/i18n-en-baseline.json",
  JSON.stringify({ baseline: `${ref}@${git("rev-parse", "--short", ref).trim()}`, messages }, null, 2) + "\n",
);
console.log(`ok: ${Object.keys(messages).length} English messages match the text found in ${ref} (${files.length} files scanned)`);
console.log(`ok: ${removed} string expressions removed from ${changed.length} changed files are all covered by the dictionary`);
