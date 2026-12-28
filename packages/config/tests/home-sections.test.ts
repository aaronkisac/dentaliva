import { describe, expect, it } from "vitest";

import {
  HOME_SECTION_IDS,
  HOME_SECTION_OPTIONS,
  HOME_SECTION_TITLES,
  orderedHomeSections,
} from "../src/home-sections";

describe("home sections single source (DSN-105)", () => {
  it("derives one Studio option per id, in order", () => {
    expect(HOME_SECTION_OPTIONS.map((option) => option.value)).toEqual([...HOME_SECTION_IDS]);
  });

  it("every option title matches the titles table and stays unique", () => {
    expect(
      HOME_SECTION_OPTIONS.every((option) => option.title === HOME_SECTION_TITLES[option.value]),
    ).toBe(true);
    expect(new Set(Object.values(HOME_SECTION_TITLES)).size).toBe(HOME_SECTION_IDS.length);
  });
});

const order = ["hero", "ticker", "cta"] as const;

describe("orderedHomeSections merges CRM order with config (DSN-114)", () => {
  it("returns the config order untouched when the CRM list is unset, null or empty", () => {
    expect(orderedHomeSections(order, undefined)).toEqual([...order]);
    expect(orderedHomeSections(order, null)).toEqual([...order]);
    expect(orderedHomeSections(order, [])).toEqual([...order]);
  });

  it("renders CRM order first and appends unlisted config sections at the end", () => {
    expect(orderedHomeSections(order, ["cta", "hero"])).toEqual(["cta", "hero", "ticker"]);
  });

  it("drops unknown ids, dedupes repeats and still appends the remainder", () => {
    expect(orderedHomeSections(order, ["bogus", "cta", "cta", "hero"])).toEqual([
      "cta",
      "hero",
      "ticker",
    ]);
  });

  it("uses the CRM order verbatim when it lists every config section", () => {
    expect(orderedHomeSections(order, ["ticker", "cta", "hero"])).toEqual([
      "ticker",
      "cta",
      "hero",
    ]);
  });
});
