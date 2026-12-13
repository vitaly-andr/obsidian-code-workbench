// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// Copyright 2026 Vitaly Andrianov. See LICENSE.

import * as obsidian from "obsidian";
import { en } from "./en";
import type { Messages } from "./en";
import { ptBR } from "./pt-BR";

// A small, dependency-free translation layer. The interface text lives in one dictionary per language
// (`en.ts` is the source of truth, `pt-BR.ts` must define exactly the same keys — the type enforces it),
// and every user-visible string is read through `t(key, params)`. English is the fallback for any
// language without a dictionary. The tool descriptions the MCP server hands to the model and the
// log lines stay in English on purpose: they are read by a model and by developers, not by the user.

export type Locale = "en" | "pt-BR";
export type MessageKey = keyof Messages;

// A plural family is written as `<base>.one` / `<base>.other`; `t("<base>", { n })` picks the form
// for `n` in the current language.
type PluralBase<K extends string> = K extends `${infer B}.other` ? B : never;
export type PluralKey = PluralBase<MessageKey>;

export type Params = Record<string, string | number>;

export const DICTIONARIES: Record<Locale, Messages> = { en, "pt-BR": ptBR };

/**
 * Maps whatever language code the host reports (Obsidian's `getLanguage()` gives `pt`, `pt-BR`,
 * `pt-PT`, `en`, `zh-TW`; moment's locale gives lower-case `pt-br`) to a dictionary. Every Portuguese
 * variant uses pt-BR; anything else, or nothing, falls back to English.
 */
export function resolveLocale(code: string | null | undefined): Locale {
  const lang = (code ?? "").trim().toLowerCase().replace(/_/g, "-");
  if (lang === "pt" || lang.startsWith("pt-")) return "pt-BR";
  return "en";
}

/**
 * The language Obsidian is set to. `getLanguage()` only exists from Obsidian 1.8.7 and the plugin
 * still supports 1.7.2, so it is looked up at runtime; older versions fall back to moment's locale,
 * which Obsidian sets to the app language.
 */
export function detectLanguageCode(host: unknown = obsidian): string | undefined {
  const api = host as { getLanguage?: () => string; moment?: { locale?: () => string } };
  try {
    if (typeof api.getLanguage === "function") return api.getLanguage();
    if (typeof api.moment?.locale === "function") return api.moment.locale();
  } catch {
    // fall through to English
  }
  return undefined;
}

let current: Locale | null = null;

/** The active locale, detected once on first use (at plugin load); changing the Obsidian language needs a restart. */
export function getLocale(): Locale {
  if (current === null) current = resolveLocale(detectLanguageCode());
  return current;
}

/** Forces a locale (tests). Pass `null` to detect again on the next call. */
export function setLocale(locale: Locale | null): void {
  current = locale;
}

function pluralCategory(locale: Locale, n: number): string {
  try {
    return new Intl.PluralRules(locale).select(n);
  } catch {
    return n === 1 ? "one" : "other";
  }
}

/** Replaces `{name}` placeholders; a placeholder with no matching parameter is left as written. */
export function interpolate(template: string, params?: Params): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (whole, name: string) =>
    Object.prototype.hasOwnProperty.call(params, name) ? String(params[name]) : whole,
  );
}

/** Pure lookup against explicit dictionaries, so tests can exercise the fallback rules. */
export function translate(
  dictionaries: Record<string, Partial<Record<string, string>>>,
  locale: string,
  key: string,
  params?: Params,
): string {
  const dict = dictionaries[locale] ?? {};
  const fallback = dictionaries.en ?? {};
  let template: string | undefined;
  if (params && typeof params.n === "number") {
    const category = pluralCategory(locale === "pt-BR" ? "pt-BR" : "en", params.n);
    template =
      dict[`${key}.${category}`] ?? dict[`${key}.other`] ?? fallback[`${key}.${category}`] ?? fallback[`${key}.other`];
  }
  template ??= dict[key] ?? fallback[key] ?? key;
  return interpolate(template, params);
}

/** Looks up a message in the active language and fills in its parameters. */
export function t(key: MessageKey | PluralKey, params?: Params): string {
  return translate(DICTIONARIES, getLocale(), key, params);
}
