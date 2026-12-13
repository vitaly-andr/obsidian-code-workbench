// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// Copyright 2026 Vitaly Andrianov. See LICENSE.

import { readFileSync } from "fs";
import * as path from "path";
import { describe, expect, it } from "vitest";
import { en } from "../../src/i18n/en";

// The fixture holds, per key, the text the plugin showed before translation existed. It is generated
// from the source of the baseline git ref by `node scripts/i18n-baseline.mjs`, never from en.ts, so
// this test fails if an English string drifts from the original.
const fixture = JSON.parse(
  readFileSync(path.resolve(__dirname, "fixtures/i18n-en-baseline.json"), "utf8"),
) as { baseline: string; messages: Record<string, string> };

const normalize = (text: string): string => text.replace(/\{\w+\}/g, "{}");

describe("English interface text is unchanged", () => {
  it("covers exactly the keys of the English dictionary", () => {
    expect(Object.keys(fixture.messages).sort()).toEqual(Object.keys(en).sort());
  });

  it("matches the pre-translation text for every key", () => {
    const changed = Object.entries(en)
      .filter(([key, value]) => normalize(value) !== fixture.messages[key])
      .map(([key]) => key);
    expect(changed).toEqual([]);
  });

  it("names the baseline it was generated from", () => {
    expect(fixture.baseline).toMatch(/@[0-9a-f]{7,}$/);
  });
});
