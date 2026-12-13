// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// Copyright 2026 Vitaly Andrianov. See LICENSE.

// Language → known language-server candidates (contracts/registry-entry.md). A static data table:
// adding or retargeting a language is an edit here, not code. The discovery layer (discovery.ts)
// reads it; only server names listed here (or a user-configured custom server, FR-025) are ever
// auto-launched (FR-023) — a command named by a project file is never run.
//
// `language` MUST be a canonical grammar id from src/treesitter/registry.ts, so the editor already
// highlights it. Template/markup-only ids (erb, ejs, slim, haml, liquid, twig, blade, pug, gherkin,
// jinja2, ini, …) have NO entry by design: they get intelligence through their embedded host
// language, not a server of their own.
//
// A note on two interpreter-hosted servers: R and Julia ship no standalone LSP binary — they run
// inside their interpreter (`R`/`julia`) loading a language-server package. The resolvable `bin` is
// therefore the interpreter, with args that start the server, and the install hint names the package
// the user must add. This is still a registry-known invocation, so FR-023 holds.
//
// The install hints are user-facing text: they come from the i18n dictionaries (src/i18n) and are
// resolved once, when this module loads.

import { t } from "../i18n";

export interface ServerSpec {
  // Server identifier, e.g. "ruby-lsp".
  id: string;
  // Executable to resolve on the resolved PATH, e.g. "ruby-lsp" (or an interpreter, see header).
  bin: string;
  // Launch args (default []).
  args?: string[];
  // How to launch when the server is project-local (e.g. via `bundle exec`). Project-local installs
  // exposed as a plain executable (node_modules/.bin/…) are found by discovery without a wrapper.
  projectLocal?: {
    wrapper: string; // e.g. "bundle"
    args: string[]; // e.g. ["exec"]
    marker: string; // file that activates the wrapper, e.g. "Gemfile"
  };
  // Workspace-root markers, nearest-up wins (FR-027). ".git" is the universal fallback before the
  // vault root.
  rootMarkers: string[];
}

export interface RegistryEntry {
  // Canonical grammar id (matches src/treesitter/registry.ts).
  language: string;
  // Ordered by preference (FR-009); first resolvable wins.
  candidates: ServerSpec[];
  // Shown when nothing is found (FR-008); text only, never install logic.
  installHint: string;
}

// Common root markers shared by several languages.
const GIT = ".git";

function entry(
  language: string,
  installHint: string,
  candidates: ServerSpec[],
): RegistryEntry {
  return { language, candidates, installHint };
}

// Project-local Ruby launch via Bundler (the validated path).
const BUNDLE: ServerSpec["projectLocal"] = { wrapper: "bundle", args: ["exec"], marker: "Gemfile" };

// The TypeScript/JavaScript family all use one server. Project-local resolution finds
// node_modules/.bin/typescript-language-server without a wrapper.
const TS_CANDIDATES: ServerSpec[] = [
  {
    id: "typescript-language-server",
    bin: "typescript-language-server",
    args: ["--stdio"],
    rootMarkers: ["tsconfig.json", "jsconfig.json", "package.json", GIT],
  },
];
const TS_HINT = t("lsp.hint.typescript");

export const REGISTRY: RegistryEntry[] = [
  // — Ruby (first end-to-end validation target) —
  entry("ruby", t("lsp.hint.ruby"), [
    { id: "ruby-lsp", bin: "ruby-lsp", args: [], projectLocal: BUNDLE, rootMarkers: ["Gemfile", GIT] },
    { id: "solargraph", bin: "solargraph", args: ["stdio"], projectLocal: BUNDLE, rootMarkers: ["Gemfile", GIT] },
  ]),

  // — TypeScript / JavaScript / TSX —
  entry("typescript", TS_HINT, TS_CANDIDATES),
  entry("javascript", TS_HINT, TS_CANDIDATES),
  entry("tsx", TS_HINT, TS_CANDIDATES),

  // — Python —
  entry("python", t("lsp.hint.python"), [
    { id: "pyright", bin: "pyright-langserver", args: ["--stdio"], rootMarkers: ["pyproject.toml", "setup.py", "setup.cfg", "requirements.txt", GIT] },
    { id: "pylsp", bin: "pylsp", args: [], rootMarkers: ["pyproject.toml", "setup.py", "setup.cfg", "requirements.txt", GIT] },
    { id: "jedi", bin: "jedi-language-server", args: [], rootMarkers: ["pyproject.toml", "setup.py", GIT] },
  ]),

  // — Rust —
  entry("rust", t("lsp.hint.rust"), [
    { id: "rust-analyzer", bin: "rust-analyzer", args: [], rootMarkers: ["Cargo.toml", GIT] },
  ]),

  // — Go —
  entry("go", t("lsp.hint.go"), [
    { id: "gopls", bin: "gopls", args: [], rootMarkers: ["go.work", "go.mod", GIT] },
  ]),

  // — C / C++ / Objective-C (clangd handles all three) —
  entry("c", t("lsp.hint.c"), [
    { id: "clangd", bin: "clangd", args: [], rootMarkers: ["compile_commands.json", "compile_flags.txt", "CMakeLists.txt", GIT] },
    { id: "ccls", bin: "ccls", args: [], rootMarkers: ["compile_commands.json", ".ccls", GIT] },
  ]),
  entry("cpp", t("lsp.hint.c"), [
    { id: "clangd", bin: "clangd", args: [], rootMarkers: ["compile_commands.json", "compile_flags.txt", "CMakeLists.txt", GIT] },
    { id: "ccls", bin: "ccls", args: [], rootMarkers: ["compile_commands.json", ".ccls", GIT] },
  ]),
  entry("objc", t("lsp.hint.objc"), [
    { id: "clangd", bin: "clangd", args: [], rootMarkers: ["compile_commands.json", "compile_flags.txt", GIT] },
  ]),

  // — C# —
  entry("csharp", t("lsp.hint.csharp"), [
    { id: "csharp-ls", bin: "csharp-ls", args: [], rootMarkers: ["global.json", GIT] },
    { id: "omnisharp", bin: "omnisharp", args: ["-lsp"], rootMarkers: ["global.json", GIT] },
  ]),

  // — Java —
  entry("java", t("lsp.hint.java"), [
    { id: "jdtls", bin: "jdtls", args: [], rootMarkers: ["pom.xml", "build.gradle", "settings.gradle", GIT] },
  ]),

  // — PHP —
  entry("php", t("lsp.hint.php"), [
    { id: "intelephense", bin: "intelephense", args: ["--stdio"], rootMarkers: ["composer.json", GIT] },
    { id: "phpactor", bin: "phpactor", args: ["language-server"], rootMarkers: ["composer.json", GIT] },
  ]),

  // — Scala —
  entry("scala", t("lsp.hint.scala"), [
    { id: "metals", bin: "metals", args: [], rootMarkers: ["build.sbt", "build.sc", GIT] },
  ]),

  // — Haskell —
  entry("haskell", t("lsp.hint.haskell"), [
    { id: "hls", bin: "haskell-language-server-wrapper", args: ["--lsp"], rootMarkers: ["stack.yaml", "cabal.project", GIT] },
  ]),

  // — Elixir —
  entry("elixir", t("lsp.hint.elixir"), [
    { id: "elixir-ls", bin: "elixir-ls", args: [], rootMarkers: ["mix.exs", GIT] },
    { id: "next-ls", bin: "next-ls", args: ["--stdio"], rootMarkers: ["mix.exs", GIT] },
  ]),

  // — Zig —
  entry("zig", t("lsp.hint.zig"), [
    { id: "zls", bin: "zls", args: [], rootMarkers: ["build.zig", GIT] },
  ]),

  // — Lua —
  entry("lua", t("lsp.hint.lua"), [
    { id: "lua-language-server", bin: "lua-language-server", args: [], rootMarkers: [".luarc.json", ".luarc.jsonc", GIT] },
  ]),

  // — Bash —
  entry("bash", t("lsp.hint.bash"), [
    { id: "bash-language-server", bin: "bash-language-server", args: ["start"], rootMarkers: [GIT] },
  ]),

  // — Swift —
  entry("swift", t("lsp.hint.swift"), [
    { id: "sourcekit-lsp", bin: "sourcekit-lsp", args: [], rootMarkers: ["Package.swift", GIT] },
  ]),

  // — R (interpreter-hosted; needs the `languageserver` package) —
  entry("r", t("lsp.hint.r"), [
    { id: "r-languageserver", bin: "R", args: ["--slave", "-e", "languageserver::run()"], rootMarkers: ["DESCRIPTION", GIT] },
  ]),

  // — Perl —
  entry("perl", t("lsp.hint.perl"), [
    { id: "pls", bin: "pls", args: [], rootMarkers: ["cpanfile", "Makefile.PL", GIT] },
    { id: "perlnavigator", bin: "perlnavigator", args: ["--stdio"], rootMarkers: ["cpanfile", GIT] },
  ]),

  // — Clojure —
  entry("clojure", t("lsp.hint.clojure"), [
    { id: "clojure-lsp", bin: "clojure-lsp", args: [], rootMarkers: ["deps.edn", "project.clj", GIT] },
  ]),

  // — Dart —
  entry("dart", t("lsp.hint.dart"), [
    { id: "dart", bin: "dart", args: ["language-server", "--protocol=lsp"], rootMarkers: ["pubspec.yaml", GIT] },
  ]),

  // — Julia (interpreter-hosted; needs the `LanguageServer` package) —
  entry("julia", t("lsp.hint.julia"), [
    { id: "julia-languageserver", bin: "julia", args: ["--startup-file=no", "-e", "using LanguageServer; runserver()"], rootMarkers: ["Project.toml", "JuliaProject.toml", GIT] },
  ]),

  // — Kotlin —
  entry("kotlin", t("lsp.hint.kotlin"), [
    { id: "kotlin-language-server", bin: "kotlin-language-server", args: [], rootMarkers: ["build.gradle.kts", "settings.gradle.kts", GIT] },
  ]),

  // — Vue —
  entry("vue", t("lsp.hint.vue"), [
    { id: "vue-language-server", bin: "vue-language-server", args: ["--stdio"], rootMarkers: ["package.json", GIT] },
  ]),

  // — Svelte —
  entry("svelte", t("lsp.hint.svelte"), [
    { id: "svelteserver", bin: "svelteserver", args: ["--stdio"], rootMarkers: ["svelte.config.js", "package.json", GIT] },
  ]),

  // — HTML / CSS / JSON (vscode-langservers-extracted) —
  entry("html", t("lsp.hint.html"), [
    { id: "vscode-html", bin: "vscode-html-language-server", args: ["--stdio"], rootMarkers: ["package.json", GIT] },
  ]),
  entry("css", t("lsp.hint.css"), [
    { id: "vscode-css", bin: "vscode-css-language-server", args: ["--stdio"], rootMarkers: ["package.json", GIT] },
  ]),
  entry("json", t("lsp.hint.json"), [
    { id: "vscode-json", bin: "vscode-json-language-server", args: ["--stdio"], rootMarkers: ["package.json", GIT] },
  ]),

  // — YAML —
  entry("yaml", t("lsp.hint.yaml"), [
    { id: "yaml-language-server", bin: "yaml-language-server", args: ["--stdio"], rootMarkers: [GIT] },
  ]),

  // — TOML —
  entry("toml", t("lsp.hint.toml"), [
    { id: "taplo", bin: "taplo", args: ["lsp", "stdio"], rootMarkers: [GIT] },
  ]),

  // — XML —
  entry("xml", t("lsp.hint.xml"), [
    { id: "lemminx", bin: "lemminx", args: [], rootMarkers: [GIT] },
  ]),

  // — SQL —
  entry("sql", t("lsp.hint.sql"), [
    { id: "sql-language-server", bin: "sql-language-server", args: ["up", "--method", "stdio"], rootMarkers: [GIT] },
  ]),

  // — Astro —
  entry("astro", t("lsp.hint.astro"), [
    { id: "astro-ls", bin: "astro-ls", args: ["--stdio"], rootMarkers: ["astro.config.mjs", "astro.config.ts", "package.json", GIT] },
  ]),
];

export function registryFor(language: string): RegistryEntry | undefined {
  return REGISTRY.find((e) => e.language === language);
}
