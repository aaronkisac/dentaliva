import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

import type { HomeSectionId } from "../src/config-types";
import type { HomeData } from "../src/content/home";
import { HomeSections } from "../components/sections/compose";

const emptyData: HomeData = {
  homePage: null,
  quickServices: [],
  doctors: [],
  faqs: [],
  testimonials: [],
  siteSettings: null,
  siteCopy: null,
  branches: [],
};

describe("HomeSections hidden filtering (DSN-56)", () => {
  const order: HomeSectionId[] = ["hero", "ticker", "cta"];
  const markers = (homePage: HomeData["homePage"]) =>
    renderToStaticMarkup(<HomeSections data={{ ...emptyData, homePage }} order={order} />)
      .match(/data-section="[^"]+"/g)
      ?.join(" ");

  it("renders every section in config order when nothing is hidden", () => {
    const all = 'data-section="hero" data-section="ticker" data-section="cta"';
    expect(markers(null)).toBe(all);
    expect(markers({ hiddenSections: [] })).toBe(all);
  });

  it("drops sections listed in hiddenSections and keeps the rest", () => {
    expect(markers({ hiddenSections: ["ticker"] })).toBe('data-section="hero" data-section="cta"');
    expect(markers({ hiddenSections: ["ticker", "cta"] })).toBe('data-section="hero"');
  });
});

describe("HomeSections CRM ordering (DSN-114)", () => {
  const order: HomeSectionId[] = ["hero", "ticker", "cta"];
  const markers = (homePage: HomeData["homePage"]) =>
    renderToStaticMarkup(<HomeSections data={{ ...emptyData, homePage }} order={order} />)
      .match(/data-section="[^"]+"/g)
      ?.join(" ");

  it("keeps config order when sectionsOrder is unset, null or empty", () => {
    const all = 'data-section="hero" data-section="ticker" data-section="cta"';
    expect(markers(null)).toBe(all);
    expect(markers({ sectionsOrder: null })).toBe(all);
    expect(markers({ sectionsOrder: [] })).toBe(all);
  });

  it("renders CRM order overriding config order", () => {
    expect(markers({ sectionsOrder: ["cta", "hero", "ticker"] })).toBe(
      'data-section="cta" data-section="hero" data-section="ticker"',
    );
  });

  it("drops unknown or pruned ids and appends missing ones in config order", () => {
    expect(markers({ sectionsOrder: ["bogus", "cta"] })).toBe(
      'data-section="cta" data-section="hero" data-section="ticker"',
    );
    expect(markers({ sectionsOrder: ["cta", "hero"] })).toBe(
      'data-section="cta" data-section="hero" data-section="ticker"',
    );
  });

  it("deduplicates repeated ids", () => {
    expect(markers({ sectionsOrder: ["hero", "hero", "ticker"] })).toBe(
      'data-section="hero" data-section="ticker" data-section="cta"',
    );
  });

  it("still respects hiddenSections under CRM order", () => {
    expect(markers({ sectionsOrder: ["cta", "ticker", "hero"], hiddenSections: ["cta"] })).toBe(
      'data-section="ticker" data-section="hero"',
    );
  });
});

describe("HomeSections object-form sectionsOrder (DSN-120)", () => {
  const order: HomeSectionId[] = ["hero", "ticker", "cta"];
  const markers = (homePage: HomeData["homePage"]) =>
    renderToStaticMarkup(<HomeSections data={{ ...emptyData, homePage }} order={order} />)
      .match(/data-section="[^"]+"/g)
      ?.join(" ");

  it("accepts drag-drop object members", () => {
    expect(markers({ sectionsOrder: [{ id: "cta" }, { id: "hero" }] })).toBe(
      'data-section="cta" data-section="hero" data-section="ticker"',
    );
  });

  it("accepts mixed shapes and falls back to config order without ids", () => {
    expect(markers({ sectionsOrder: [{ id: "cta" }, {}, "hero"] })).toBe(
      'data-section="cta" data-section="hero" data-section="ticker"',
    );
    expect(markers({ sectionsOrder: [{}] })).toBe(
      'data-section="hero" data-section="ticker" data-section="cta"',
    );
  });
});
