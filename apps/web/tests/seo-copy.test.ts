import { describe, expect, it } from "vitest";

import type { SiteCopy } from "../src/content/site-copy";
import { listingSeo } from "../src/seo-copy";

const pair = (title?: string, description?: string) => ({
  ...(title ? { title: { tr: title, en: title, nl: title } } : {}),
  ...(description ? { description: { tr: description, en: description, nl: description } } : {}),
});

describe("listingSeo (DSN-113)", () => {
  it("resolves both title and description for the active locale", () => {
    const copy = {
      seo: { services: pair("Tedavilerimiz", "Dentaliva tedavileri") },
    } as unknown as SiteCopy;
    expect(listingSeo(copy, "services")).toEqual({
      title: "Tedavilerimiz",
      description: "Dentaliva tedavileri",
    });
  });

  it("omits empty fields so callers fall back to page-strings", () => {
    const copy = {
      seo: { about: pair(undefined, "Dentaliva hakkında") },
    } as unknown as SiteCopy;
    expect(listingSeo(copy, "about")).toEqual({ description: "Dentaliva hakkında" });
  });

  it("returns an empty object without copy or without the seo block", () => {
    expect(listingSeo(null, "contact")).toEqual({});
    expect(listingSeo({}, "contact")).toEqual({});
    expect(listingSeo({ seo: null }, "contact")).toEqual({});
  });

  it("trims whitespace around the resolved values", () => {
    const copy = {
      seo: { blog: pair("  Blog  ", " Diş sağlığı yazıları ") },
    } as unknown as SiteCopy;
    expect(listingSeo(copy, "blog")).toEqual({
      title: "Blog",
      description: "Diş sağlığı yazıları",
    });
  });
});
