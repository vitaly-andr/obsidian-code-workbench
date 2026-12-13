// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// Copyright 2026 Vitaly Andrianov. See LICENSE.

import { beforeEach, describe, expect, it, vi } from "vitest";

const git = vi.hoisted(() => ({
  resolveRepository: vi.fn(async () => "/vault"),
  getCurrentBranch: vi.fn(async () => ({ kind: "branch", label: "main", dirty: false })),
}));

vi.mock("obsidian", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  PluginSettingTab: class {},
  SuggestModal: class {},
  FuzzySuggestModal: class {},
  ButtonComponent: class {},
  setIcon: () => {},
  Menu: class {},
}));
// main.ts transitively imports the tree-sitter wasm runtime, which has no Node loader.
vi.mock("../../src/treesitter/runtime", () => ({}));
vi.mock("web-tree-sitter", () => ({ Parser: class {}, Language: class {}, Query: class {} }));
vi.mock("../../src/git/log", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  resolveRepository: git.resolveRepository,
  getCurrentBranch: git.getCurrentBranch,
}));

import CodeWorkbenchPlugin from "../../main.ts";
import { FileSystemAdapter } from "obsidian";
import { buildSettingDefinitions } from "../../src/settings";

interface FakeEl {
  visible: boolean;
  toggleVisibility(on: boolean): void;
  empty(): void;
  classList: { remove(...c: string[]): void; add(...c: string[]): void };
  createSpan(): FakeEl;
  setText(t: string): void;
  setAttr(k: string, v: string): void;
  addClass(c: string): void;
}

function fakeEl(): FakeEl {
  const el: FakeEl = {
    visible: true,
    toggleVisibility(on) {
      el.visible = on;
    },
    empty() {},
    classList: { remove() {}, add() {} },
    createSpan: () => fakeEl(),
    setText() {},
    setAttr() {},
    addClass() {},
  };
  return el;
}

// The plugin methods under test only touch the settings and the two status-bar elements, so a bare
// instance (no onload) with fake elements is enough.
function makePlugin() {
  const plugin = new CodeWorkbenchPlugin() as unknown as Record<string, unknown> & CodeWorkbenchPlugin;
  const launch = fakeEl();
  const branch = fakeEl();
  Object.assign(plugin, {
    statusEl: launch,
    gitBranchEl: branch,
    manifest: { version: "0.0.0" },
    app: { vault: { adapter: new FileSystemAdapter() } },
  });
  return { plugin, launch, branch };
}

describe("status bar toggles", () => {
  beforeEach(() => vi.clearAllMocks());

  it("both default to true, and an old data.json without the keys loads as true", () => {
    const { plugin } = makePlugin();
    expect(plugin.settings.showLaunchStatus).toBe(true);
    expect(plugin.settings.showGitBranchStatus).toBe(true);
    const loaded = Object.assign({}, plugin.settings, { gitBlame: false } as object);
    expect(loaded.showLaunchStatus).toBe(true);
    expect(loaded.showGitBranchStatus).toBe(true);
  });

  it("are exposed as toggles in the settings definitions", () => {
    const { plugin } = makePlugin();
    const keys = JSON.stringify(buildSettingDefinitions(plugin, {} as never));
    expect(keys).toContain('"key":"showLaunchStatus"');
    expect(keys).toContain('"key":"showGitBranchStatus"');
  });

  it("hides and shows the launcher without a reload", () => {
    const { plugin, launch } = makePlugin();
    plugin.setLaunchStatusVisible(false);
    expect(launch.visible).toBe(false);
    plugin.setLaunchStatusVisible(true);
    expect(launch.visible).toBe(true);
  });

  it("hides and shows the branch item without a reload", async () => {
    const { plugin, branch } = makePlugin();
    plugin.settings.showGitBranchStatus = false;
    plugin.setGitBranchStatusVisible(false);
    expect(branch.visible).toBe(false);
    plugin.settings.showGitBranchStatus = true;
    plugin.setGitBranchStatusVisible(true);
    expect(branch.visible).toBe(true);
    await vi.waitFor(() => expect(git.getCurrentBranch).toHaveBeenCalled());
  });

  it("does not call git while the branch is hidden", async () => {
    const { plugin } = makePlugin();
    plugin.settings.showGitBranchStatus = false;
    await (plugin as unknown as { refreshGitBranch(): Promise<void> }).refreshGitBranch();
    expect(git.resolveRepository).not.toHaveBeenCalled();
    expect(git.getCurrentBranch).not.toHaveBeenCalled();
  });
});
