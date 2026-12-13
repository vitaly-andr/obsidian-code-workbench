// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// Copyright 2026 Vitaly Andrianov. See LICENSE.

import type CodeWorkbenchPlugin from "../../main";
import { t } from "../i18n";
import { BACKEND_PRESETS } from "../util/agent-backends";
import { LAUNCHER_INTRO } from "./copy";
import {
  addBackendButton,
  backendConsoleBlock,
  backendRow,
  backendTiersBlock,
  companionBlock,
  connectionStatus,
  contactButtons,
  customServersBlock,
  demoButton,
  donateBlock,
  featuresBlock,
  formatButton,
  graphButton,
  introBlock,
  languageTableBlock,
  launchButton,
  licenseBlock,
  linkButton,
  optionalNoteBlock,
  paragraphBlock,
  scanBlock,
  sponsorshipBlock,
  supportIntroBlock,
  telegramQrBlock,
  tryItBlock,
  usingItBlock,
} from "./blocks";
import type { CwDef, CwItem, CwRender, SettingsHost } from "./types";

// The settings tab as data. Obsidian ≥ 1.13 renders this array and builds its settings search
// index from it; older versions get the same array painted by legacy.ts. Declaring it once is what
// keeps the two in step.
//
// This function runs at plugin load — Obsidian calls `update()` from `addSettingTab()` so the
// index is ready before the tab is ever opened. It must therefore stay allocation-only: anything
// that scans, fetches or imports belongs inside a `render` callback (blocks.ts), which runs only
// when the tab is on screen.

/** A row whose whole content is painted by a block: no name, and nothing to index. */
function prose(render: CwRender): CwDef {
  return { name: "", searchable: false, render };
}

export function buildSettingDefinitions(plugin: CodeWorkbenchPlugin, host: SettingsHost): CwItem[] {
  const lsp = (): boolean => plugin.settings.lsp.enabled;

  return [
    prose(introBlock(plugin)),

    { type: "group", heading: t("settings.group.whatMakesItDifferent"), items: [prose(featuresBlock())] },
    { type: "group", heading: t("settings.group.usingIt"), items: [prose(usingItBlock())] },
    { type: "group", heading: t("settings.group.languageSupport"), items: [prose(languageTableBlock())] },
    {
      type: "group",
      heading: t("settings.group.tryIt"),
      items: [
        prose(tryItBlock()),
        {
          name: t("settings.demoFiles.name"),
          desc: t("settings.demoFiles.desc"),
          aliases: ["examples", "try it"],
          render: demoButton(plugin),
        },
      ],
    },

    prose(optionalNoteBlock()),

    {
      name: t("settings.shareSelection.name"),
      desc: t("settings.shareSelection.desc"),
      aliases: ["at-mention", "send to claude"],
      control: { type: "toggle", key: "shareSelection" },
    },
    {
      name: t("settings.treeSitter.name"),
      desc: t("settings.treeSitter.desc"),
      aliases: ["tree-sitter", "colors", "syntax colors"],
      control: { type: "toggle", key: "treeSitter" },
    },
    {
      name: t("settings.indentGuides.name"),
      desc: t("settings.indentGuides.desc"),
      aliases: ["indent rulers", "whitespace", "alignment"],
      control: { type: "toggle", key: "indentGuides" },
    },
    {
      name: t("settings.gitBlame.name"),
      desc: t("settings.gitBlame.desc"),
      aliases: ["annotate", "authorship", "who changed", "last commit"],
      control: { type: "toggle", key: "gitBlame" },
    },
    {
      name: t("settings.gitDecorations.name"),
      desc: t("settings.gitDecorations.desc"),
      aliases: ["decorations", "source control", "vcs", "dirty"],
      control: { type: "toggle", key: "gitDecorations" },
    },
    {
      name: t("settings.fileIcons.name"),
      desc: t("settings.fileIcons.desc"),
      aliases: ["material icons", "explorer icons"],
      control: { type: "toggle", key: "fileIcons" },
    },
    {
      name: t("settings.showHiddenFiles.name"),
      desc: t("settings.showHiddenFiles.desc"),
      aliases: ["dotfiles"],
      control: { type: "toggle", key: "showHiddenFiles" },
    },

    {
      type: "group",
      heading: t("settings.group.vaultTools"),
      items: [
        {
          name: t("settings.vaultTools.name"),
          desc: t("settings.vaultTools.desc"),
          aliases: ["mcp", "model context protocol", "agent tools", "wikilinks", "companion"],
          control: { type: "toggle", key: "vaultTools" },
        },
        { ...prose(companionBlock(plugin)), visible: () => plugin.settings.vaultTools },
      ],
    },

    // Editor-LSP (005-editor-lsp): the master switch, then the sub-settings it gates. The
    // persisted shape and the discovery/runtime already honour these; this is the user surface.
    {
      type: "group",
      heading: t("settings.group.lsp"),
      items: [
        {
          // Named for what the audience calls it. The old name is kept as a search term, and so are
          // the server names: a user who types "pyright" wants this switch, and while it is off the
          // detected-servers rows below are hidden and therefore out of the index entirely.
          name: t("settings.lsp.name"),
          desc: t("settings.lsp.desc"),
          aliases: [
            "intellisense",
            "autocomplete",
            "editor language intelligence",
            "ruby-lsp",
            "pyright",
            "gopls",
            "rust-analyzer",
            "clangd",
            "typescript-language-server",
          ],
          control: { type: "toggle", key: "lsp.enabled" },
        },
        {
          // Agent diagnostics (FR-026): route the editor's LSP diagnostics into the IDE
          // getDiagnostics tool so Claude gets an edit → verify → fix loop.
          name: t("settings.lspExposeToAgent.name"),
          desc: t("settings.lspExposeToAgent.desc"),
          aliases: ["problems", "lint"],
          control: { type: "toggle", key: "lsp.exposeToAgent" },
          visible: lsp,
        },
        {
          // Inlay hints (010): the server's inferred-type and parameter-name hints, inline.
          name: t("settings.lspInlayHints.name"),
          desc: t("settings.lspInlayHints.desc"),
          aliases: ["type hints", "signature"],
          control: { type: "toggle", key: "lsp.inlayHints", defaultValue: true },
          visible: lsp,
        },
        {
          // Semantic highlighting (011): recolor tokens by the server's classification.
          name: t("settings.lspSemanticTokens.name"),
          desc: t("settings.lspSemanticTokens.desc"),
          aliases: ["symbol colors"],
          control: { type: "toggle", key: "lsp.semanticTokens", defaultValue: true },
          visible: lsp,
        },
        {
          // Code folding (012): a fold gutter driven by the server's structural regions.
          name: t("settings.lspFolding.name"),
          desc: t("settings.lspFolding.desc"),
          aliases: ["outline"],
          control: { type: "toggle", key: "lsp.folding", defaultValue: true },
          visible: lsp,
        },
      ],
    },
    {
      // Detected language servers (006). The scan itself runs from the block, not from here.
      type: "group",
      heading: t("settings.group.detectedServers"),
      visible: lsp,
      items: [
        prose(scanBlock(plugin)),
        {
          name: t("settings.customServers.name"),
          desc: t("settings.customServers.desc"),
          aliases: ["lsp command", "server path", "override discovery"],
          render: customServersBlock(plugin),
        },
      ],
    },

    {
      name: t("settings.connection.name"),
      desc: t("settings.connection.desc"),
      aliases: ["websocket", "ide", "lock file", "status"],
      render: connectionStatus(plugin),
    },

    { type: "group", heading: t("settings.group.agentLauncher"), items: launcherItems(plugin, host) },

    // Three capabilities that have no setting of their own, and were therefore unreachable from
    // settings search. Named here so a search for "prettier", "branch" or "diff" lands somewhere
    // that says what the plugin does and how to reach it (017 US4).
    {
      type: "group",
      heading: t("settings.group.commandsAndPanels"),
      items: [
        {
          name: t("settings.formatCode.name"),
          desc: t("settings.formatCode.desc"),
          aliases: ["prettier", "dprint", "clang-format", "rustfmt", "gofmt", "ruff", "beautify"],
          render: formatButton(plugin),
        },
        {
          name: t("settings.gitGraph.name"),
          desc: t("settings.gitGraph.desc"),
          aliases: ["log", "commits"],
          render: graphButton(plugin),
        },
        {
          name: t("settings.keepReject.name"),
          desc: t("settings.keepReject.desc"),
          aliases: ["accept", "review changes", "side by side", "merge"],
          render: linkButton(
            t("settings.keepReject.link"),
            "https://github.com/vitaly-andr/obsidian-code-workbench#git-review",
          ),
        },
      ],
    },

    {
      type: "group",
      heading: t("settings.group.support"),
      cls: "cw-support",
      items: [
        prose(supportIntroBlock()),
        prose(donateBlock()),
        {
          name: t("settings.star.name"),
          desc: t("settings.star.desc"),
          render: linkButton(t("settings.star.button"), "https://github.com/vitaly-andr/obsidian-code-workbench"),
        },
        {
          name: t("settings.changelog.name"),
          desc: t("settings.changelog.desc", { version: plugin.manifest.version }),
          render: linkButton(
            t("settings.changelog.button"),
            "https://github.com/vitaly-andr/obsidian-code-workbench/blob/main/CHANGELOG.md",
          ),
        },
        prose(sponsorshipBlock()),
        {
          name: t("settings.contact.name"),
          desc: t("settings.contact.desc"),
          render: contactButtons(),
        },
        prose(telegramQrBlock()),
      ],
    },

    prose(licenseBlock()),
  ];
}

/**
 * One block per backend preset — the configured backend or the button that adds it — followed by
 * the launch buttons. At most one backend per preset: a second would only duplicate the same
 * endpoint and models.
 */
function launcherItems(plugin: CodeWorkbenchPlugin, host: SettingsHost): CwDef[] {
  const items: CwDef[] = [prose(paragraphBlock(LAUNCHER_INTRO))];
  const profiles = plugin.settings.launchProfiles;

  for (const preset of Object.values(BACKEND_PRESETS)) {
    items.push(prose(backendConsoleBlock(preset.id)));
    const profile = profiles.find((p) => p.backend?.presetId === preset.id);
    if (!profile) {
      items.push({
        name: t("settings.addBackend", { name: preset.name }),
        desc: preset.tagline,
        render: addBackendButton(plugin, preset.id, host),
      });
      continue;
    }
    items.push({ name: profile.name || preset.name, render: backendRow(plugin, profile, host) });
    items.push(prose(backendTiersBlock(preset.id)));
  }

  items.push({
    name: t("settings.launchClaude.name"),
    desc: t("settings.launchClaude.desc"),
    aliases: ["start session", "run"],
    render: launchButton(plugin),
  });
  // A launch button per configured backend, next to the Claude one.
  for (const backend of profiles.filter((p) => p.backend)) {
    items.push({
      name: t("settings.launchBackend.name", { name: backend.name }),
      desc: t("settings.launchBackend.desc"),
      render: launchButton(plugin, backend),
    });
  }

  return items;
}
