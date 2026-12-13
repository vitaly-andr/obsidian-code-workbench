// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// Copyright 2026 Vitaly Andrianov. See LICENSE.

// Text and content tables for the settings tab, kept apart from the DOM that renders them
// (blocks.ts) and from the definitions that structure it (definitions.ts). The prose itself lives in
// the i18n dictionaries (src/i18n); this file only gathers it. The constants are read once, at plugin
// load, in the language Obsidian is set to.

import { t } from "../i18n";

// Language coverage shown on the settings page: [name, highlighting, diagnostics, formatting].
export const LANGS: ReadonlyArray<readonly [string, boolean, boolean, boolean]> = [
  ["Astro", true, true, true],
  ["Blade", true, true, false],
  ["C", true, true, true],
  ["C#", true, true, false],
  ["C++", true, true, true],
  ["Clojure", true, true, false],
  ["CSS", true, true, true],
  ["Dart", true, true, true],
  ["Diff", true, false, false],
  ["EJS", true, true, false],
  ["Elixir", true, true, false],
  ["ERB", true, true, false],
  ["ETLua", true, true, false],
  ["Gherkin", true, true, false],
  ["Go", true, true, true],
  ["Haml", true, true, false],
  ["Handlebars", true, true, false],
  ["Haskell", true, true, false],
  ["HTML", true, true, true],
  ["INI", true, true, false],
  ["Java", true, true, true],
  ["JavaScript", true, true, true],
  ["Jinja2", true, true, true],
  ["JSON", true, true, true],
  ["Julia", true, true, false],
  ["Kotlin", true, true, false],
  ["Less", true, false, true],
  ["Liquid", true, true, false],
  ["Lua", true, true, true],
  ["Objective-C", true, true, true],
  ["Perl", true, true, false],
  ["PHP", true, true, true],
  ["Pug", true, true, false],
  ["Python", true, true, true],
  ["R", true, true, false],
  ["Ruby", true, true, true],
  ["Rust", true, true, true],
  ["Scala", true, true, false],
  ["SCSS", true, false, true],
  ["Shell", true, true, true],
  ["Slim", true, true, false],
  ["SQL", true, true, true],
  ["Svelte", true, true, true],
  ["Swift", true, true, false],
  ["TOML", true, true, true],
  ["Twig", true, true, false],
  ["TypeScript", true, true, true],
  ["Vue", true, true, true],
  ["WebAssembly (WAT)", true, false, false],
  ["XML", true, true, true],
  ["YAML", true, true, true],
  ["Zig", true, true, true],
];

// Human-readable label for a canonical grammar id (src/lsp/registry.ts), for the "Detected language
// servers" list (006). Falls back to a capitalized id for anything not listed here.
export const LANGUAGE_DISPLAY_NAMES: Record<string, string> = {
  ruby: "Ruby", typescript: "TypeScript", javascript: "JavaScript", tsx: "TSX", python: "Python",
  rust: "Rust", go: "Go", c: "C", cpp: "C++", objc: "Objective-C", csharp: "C#", java: "Java",
  php: "PHP", scala: "Scala", haskell: "Haskell", elixir: "Elixir", zig: "Zig", lua: "Lua",
  bash: "Bash", swift: "Swift", r: "R", perl: "Perl", clojure: "Clojure", dart: "Dart",
  julia: "Julia", kotlin: "Kotlin", vue: "Vue", svelte: "Svelte", html: "HTML", css: "CSS",
  json: "JSON", yaml: "YAML", toml: "TOML", xml: "XML", sql: "SQL", astro: "Astro",
};

export const INTRO_PARAGRAPHS: readonly string[] = [t("copy.intro.1"), t("copy.intro.2"), t("copy.intro.3")];

export const INTRO_PITCH = t("copy.pitch");

export const FEATURES: ReadonlyArray<readonly [string, string]> = [
  [t("copy.feature.1.lead"), t("copy.feature.1.text")],
  [t("copy.feature.2.lead"), t("copy.feature.2.text")],
  [t("copy.feature.3.lead"), t("copy.feature.3.text")],
  [t("copy.feature.4.lead"), t("copy.feature.4.text")],
  [t("copy.feature.5.lead"), t("copy.feature.5.text")],
  [t("copy.feature.6.lead"), t("copy.feature.6.text")],
  [t("copy.feature.7.lead"), t("copy.feature.7.text")],
  [t("copy.feature.8.lead"), t("copy.feature.8.text")],
  [t("copy.feature.9.lead"), t("copy.feature.9.text")],
  [t("copy.feature.10.lead"), t("copy.feature.10.text")],
  [t("copy.feature.11.lead"), t("copy.feature.11.text")],
];

/** Screenshot key → alt text and the caption printed under it. */
export const SHOTS: ReadonlyArray<readonly [string, string, string]> = [
  ["DIFF_SHOT", t("copy.shot.diff.alt"), t("copy.shot.diff.caption")],
  ["GIT_BRANCH_SHOT", t("copy.shot.gitBranch.alt"), t("copy.shot.gitBranch.caption")],
  ["GIT_GRAPH_SHOT", t("copy.shot.gitGraph.alt"), t("copy.shot.gitGraph.caption")],
  ["GIT_BLAME_SHOT", t("copy.shot.gitBlame.alt"), t("copy.shot.gitBlame.caption")],
  ["ICONS_SHOT", t("copy.shot.icons.alt"), t("copy.shot.icons.caption")],
  ["HIDDEN_SHOT", t("copy.shot.hidden.alt"), t("copy.shot.hidden.caption")],
];

export const USING_IT_STEPS: readonly string[] = [
  t("copy.step.1"),
  t("copy.step.2"),
  t("copy.step.3"),
  t("copy.step.4"),
  t("copy.step.5"),
  t("copy.step.6"),
];

export const CONNECT_CAPTION = t("copy.connectCaption");

export const LANGUAGE_SUPPORT_INTRO = t("copy.languageSupportIntro");

export const OPTIONAL_NOTE = t("copy.optionalNote");

export const LAUNCHER_INTRO = t("copy.launcherIntro");

export const SUPPORT_TEXT = t("copy.supportText");

export const DONATE_TEXT = t("copy.donateText");

export const SPONSORSHIP_TEXT = t("copy.sponsorshipText");

export const LICENSE_TEXT = t("copy.licenseText");
