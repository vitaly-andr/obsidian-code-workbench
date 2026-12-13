// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// Copyright 2026 Vitaly Andrianov. See LICENSE.

import { readdirSync, readFileSync, statSync } from "fs";
import * as path from "path";
import { afterEach, describe, expect, it } from "vitest";
import {
  DICTIONARIES,
  detectLanguageCode,
  interpolate,
  resolveLocale,
  setLocale,
  t,
  translate,
} from "../../src/i18n";
import { en } from "../../src/i18n/en";
import { ptBR } from "../../src/i18n/pt-BR";

const placeholders = (text: string): string[] => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

afterEach(() => setLocale(null));

describe("dictionaries", () => {
  it("define exactly the same keys in English and pt-BR", () => {
    expect(Object.keys(ptBR).sort()).toEqual(Object.keys(en).sort());
  });

  it("use the same {placeholders} for every key", () => {
    const mismatched = Object.keys(en).filter(
      (key) =>
        JSON.stringify(placeholders(en[key as keyof typeof en])) !==
        JSON.stringify(placeholders(ptBR[key as keyof typeof ptBR])),
    );
    expect(mismatched).toEqual([]);
  });

  it("have no empty text and no stray braces", () => {
    for (const dict of [en, ptBR] as Array<Record<string, string>>) {
      for (const [key, value] of Object.entries(dict)) {
        expect(value.trim(), key).not.toBe("");
        expect(value.replace(/\{\w+\}/g, ""), key).not.toMatch(/[{}]/);
      }
    }
  });

  it("keep a .one and .other form for every plural family, in both languages", () => {
    for (const dict of [en, ptBR] as Array<Record<string, string>>) {
      for (const key of Object.keys(dict)) {
        if (key.endsWith(".one")) expect(dict[key.replace(/\.one$/, ".other")], key).toBeDefined();
        if (key.endsWith(".other")) expect(dict[key.replace(/\.other$/, ".one")], key).toBeDefined();
      }
    }
  });
});

describe("source usage", () => {
  const root = path.resolve(__dirname, "../..");
  const files: string[] = [path.join(root, "main.ts")];
  const walk = (dir: string): void => {
    for (const name of readdirSync(dir)) {
      const full = path.join(dir, name);
      if (statSync(full).isDirectory()) {
        if (name !== "i18n") walk(full);
      } else if (name.endsWith(".ts")) files.push(full);
    }
  };
  walk(path.join(root, "src"));
  const used = new Set<string>();
  for (const file of files) {
    for (const m of readFileSync(file, "utf8").matchAll(/(?<![\w.])t\(\s*"([^"]+)"/g)) used.add(m[1]);
  }

  it("only calls t() with keys that exist", () => {
    const known = new Set(Object.keys(en).map((k) => k.replace(/\.(one|other)$/, "")));
    expect([...used].filter((key) => !known.has(key))).toEqual([]);
  });

  it("leaves no key unused", () => {
    const unused = Object.keys(en).filter((key) => !used.has(key.replace(/\.(one|other)$/, "")));
    expect(unused).toEqual([]);
  });
});

describe("resolveLocale", () => {
  it("maps every Portuguese variant to pt-BR", () => {
    for (const code of ["pt", "pt-BR", "pt-br", "pt_BR", "pt-PT", "pt-pt", "PT"]) {
      expect(resolveLocale(code), code).toBe("pt-BR");
    }
  });

  it("falls back to English for other languages and for nothing", () => {
    for (const code of ["en", "en-GB", "fr", "es", "zh-TW", "ptx", "", "  ", undefined, null]) {
      expect(resolveLocale(code), String(code)).toBe("en");
    }
  });
});

describe("detectLanguageCode", () => {
  it("prefers Obsidian's getLanguage() when it exists", () => {
    expect(detectLanguageCode({ getLanguage: () => "pt-BR", moment: { locale: () => "en" } })).toBe("pt-BR");
  });

  it("falls back to moment's locale on an Obsidian without getLanguage()", () => {
    expect(detectLanguageCode({ moment: { locale: () => "pt-br" } })).toBe("pt-br");
  });

  it("returns undefined when neither is available or one throws", () => {
    expect(detectLanguageCode({})).toBeUndefined();
    expect(detectLanguageCode({ moment: () => ({}) })).toBeUndefined();
    expect(
      detectLanguageCode({
        getLanguage: () => {
          throw new Error("boom");
        },
      }),
    ).toBeUndefined();
  });
});

describe("interpolate", () => {
  it("fills {n} and {name} and leaves unknown placeholders as written", () => {
    expect(interpolate("{n} files in {name}", { n: 3, name: "docs" })).toBe("3 files in docs");
    expect(interpolate("hello {who}", { name: "x" })).toBe("hello {who}");
    expect(interpolate("plain")).toBe("plain");
  });

  it("does not re-expand placeholders found inside a parameter value", () => {
    expect(interpolate("{a} {b}", { a: "{b}", b: "x" })).toBe("{b} x");
  });
});

describe("translate / t", () => {
  const dictionaries = {
    en: { greeting: "Hello {name}", only: "English only", "files.one": "{n} file", "files.other": "{n} files" },
    "pt-BR": { greeting: "Olá {name}", "files.one": "{n} arquivo", "files.other": "{n} arquivos" },
  };

  it("uses the requested language, with English as the fallback", () => {
    expect(translate(dictionaries, "pt-BR", "greeting", { name: "Ana" })).toBe("Olá Ana");
    expect(translate(dictionaries, "pt-BR", "only")).toBe("English only");
    expect(translate(dictionaries, "fr", "greeting", { name: "Ana" })).toBe("Hello Ana");
    expect(translate(dictionaries, "en", "missing.key")).toBe("missing.key");
  });

  it("picks the plural form for n", () => {
    expect(translate(dictionaries, "en", "files", { n: 1 })).toBe("1 file");
    expect(translate(dictionaries, "en", "files", { n: 0 })).toBe("0 files");
    expect(translate(dictionaries, "en", "files", { n: 2 })).toBe("2 files");
    expect(translate(dictionaries, "pt-BR", "files", { n: 1 })).toBe("1 arquivo");
    expect(translate(dictionaries, "pt-BR", "files", { n: 5 })).toBe("5 arquivos");
  });

  it("t() follows the active locale and falls back to English for an unsupported one", () => {
    setLocale("pt-BR");
    expect(t("command.formatCodeFile")).toBe(ptBR["command.formatCodeFile"]);
    expect(t("notice.demoAdded", { n: 1, folder: "x" })).toBe('Code Workbench: 1 arquivo de demonstração adicionado a "x"');
    expect(t("notice.demoAdded", { n: 12, folder: "x" })).toBe('Code Workbench: 12 arquivos de demonstração adicionados a "x"');
    setLocale("en");
    expect(t("command.formatCodeFile")).toBe("Format code file");
    expect(DICTIONARIES.en).toBe(en);
  });

  it("writes the git blame ages with a space and plural months and years in pt-BR, unchanged in English", () => {
    setLocale("pt-BR");
    expect([t("blame.minutes", { n: 2 }), t("blame.hours", { n: 3 }), t("blame.days", { n: 5 }), t("blame.weeks", { n: 2 })]).toEqual([
      "2 min",
      "3 h",
      "5 d",
      "2 sem",
    ]);
    expect([t("blame.months", { n: 1 }), t("blame.months", { n: 2 }), t("blame.years", { n: 1 }), t("blame.years", { n: 2 })]).toEqual([
      "1 mês",
      "2 meses",
      "1 ano",
      "2 anos",
    ]);
    setLocale("en");
    expect([t("blame.months", { n: 1 }), t("blame.months", { n: 2 }), t("blame.years", { n: 1 }), t("blame.years", { n: 2 })]).toEqual([
      "1mo",
      "2mo",
      "1y",
      "2y",
    ]);
  });

  it("detects English under the test host (no getLanguage, no moment.locale)", () => {
    setLocale(null);
    expect(t("command.formatCodeFile")).toBe("Format code file");
  });

  it("keeps the interface wording the plan asks for", () => {
    expect(ptBR["settings.group.support"]).toBe("Apoie o projeto");
    expect(ptBR["hiddenFile.refuseSave"]).toBe("Code Workbench: não é permitido salvar fora do cofre");
    expect(ptBR["copy.step.2"]).toContain("Ligue a opção Ativar destaque de sintaxe, abaixo,");
    expect(ptBR["settings.scan.showAllNotInstalled"]).toBe("Mostrar tudo / não instalados");
    // The "no servers detected" text points the reader at that exact row name.
    expect(ptBR["settings.scan.noneDetectedDesc"]).toContain(`"${ptBR["settings.scan.showAllNotInstalled"]}"`);
    expect(en["settings.scan.noneDetectedDesc"]).toContain(`"${en["settings.scan.showAllNotInstalled"]}"`);
    // Prose that names a command or a setting must use that item's translated name.
    expect(ptBR["copy.step.3"]).toContain(ptBR["command.formatCodeFile"]);
    expect(ptBR["copy.step.5"]).toContain(ptBR["command.addSelectionToContext"]);
    expect(ptBR["copy.step.5"]).toContain(ptBR["settings.shareSelection.name"]);
    expect(ptBR["settings.shareSelection.desc"]).toContain(ptBR["command.addSelectionToContext"]);
    expect(ptBR["settings.formatCode.desc"]).toContain(ptBR["command.formatCodeFile"]);
  });
});
