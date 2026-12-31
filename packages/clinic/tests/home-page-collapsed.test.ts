import { describe, expect, it } from "vitest";

import { homePage } from "../src/documents/home-page";

// DSN-118 (issue #455): Aaron "CRM'de bölümleri alt alta görmek sıkıcı ve
// uzun" — homePage'teki object-typed bölüm alanları katlanmış başlar
// (akordeon; seo/pageSeoPair deseni). Array alanlarda Sanity bu seçeneği
// desteklemez → yalnız object alanlarda iddia edilir.

type AnyField = { name?: string; type?: string; options?: Record<string, unknown> };

function fieldNamed(name: string): AnyField | undefined {
  return (homePage.fields ?? []).find((f) => (f as AnyField).name === name);
}

const COLLAPSED_SECTIONS = [
  "hero",
  "trustStrip",
  "about",
  "reviewForm",
  "teamSection",
  "travelStay",
  "aftercare",
  "howItWorks",
  "cta",
] as const;

describe("homePage katlanmış bölüm objeleri (DSN-118)", () => {
  it("section objects declare collapsible+collapsed", () => {
    for (const name of COLLAPSED_SECTIONS) {
      const field = fieldNamed(name);
      expect(field, `${name} must exist`).toBeDefined();
      expect(field!.type, `${name} type`).toBe("object");
      expect(field!.options, `${name}.options`).toEqual({
        collapsible: true,
        collapsed: true,
      });
    }
  });

  it("array-typed section fields stay untouched (Sanity supports this on objects only)", () => {
    for (const name of ["treatmentPaths", "videoEmbeds", "instagramEmbeds", "hiddenSections"]) {
      const field = fieldNamed(name);
      expect(field, `${name} must exist`).toBeDefined();
      expect(field!.options?.collapsible, `${name} collapsible`).toBeUndefined();
    }
  });

  it("seo field is the shared already-collapsed object", () => {
    const seo = fieldNamed("seo");
    expect(seo, "seo must exist").toBeDefined();
    expect(seo!.type).toBe("seo");
  });
});
