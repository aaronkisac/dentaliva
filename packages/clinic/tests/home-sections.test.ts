import { describe, expect, it } from "vitest";

import { HOME_SECTION_IDS } from "@dentaliva/config/home-sections";

import { homePage } from "../src/documents/home-page";

type AnyOption = { title: string; value: string };

type AnyMember = {
  name?: string;
  type?: string;
  fields?: AnyField[];
  preview?: { prepare?: (value?: unknown) => unknown };
};

type AnyField = {
  name?: string;
  options?: { list?: AnyOption[] };
  of?: AnyMember[];
  initialValue?: unknown;
  validation?: (rule: unknown) => unknown;
};

describe("hiddenSections options derive from HOME_SECTION_IDS (DSN-105)", () => {
  it("the Studio option set equals the composition engine id set", () => {
    const field = (homePage.fields as AnyField[]).find((f) => f.name === "hiddenSections");
    expect(field).toBeDefined();
    const options = field?.options?.list ?? [];
    expect(options.map((option) => option.value)).toEqual([...HOME_SECTION_IDS]);
    expect(new Set(options.map((option) => option.title)).size).toBe(options.length);
  });
});

describe("sectionsOrder drag-drop list (DSN-120)", () => {
  const field = (homePage.fields as AnyField[]).find((f) => f.name === "sectionsOrder");
  const member = field?.of?.[0];
  const idField = member?.fields?.find((f) => f.name === "id");

  it("member is a named object whose id field carries the section dropdown", () => {
    expect(member?.type).toBe("object");
    expect(member?.name).toBe("homeSectionOrderItem");
    expect(idField?.options?.list?.map((option) => option.value)).toEqual([...HOME_SECTION_IDS]);
    expect(new Set(idField?.options?.list?.map((option) => option.title)).size).toBe(
      HOME_SECTION_IDS.length,
    );
  });

  it("initialValue materializes every section in code order", () => {
    const initial = (
      field?.initialValue as () => Array<{ _type: string; id: string }> | undefined
    )();
    expect(initial?.map((item) => item.id)).toEqual([...HOME_SECTION_IDS]);
    expect(new Set(initial?.map((item) => item._type))).toEqual(new Set(["homeSectionOrderItem"]));
  });

  it("preview shows the studio title, falling back for unknown or missing ids", () => {
    const prepare = member?.preview?.prepare;
    expect(prepare?.({ id: "hero" })).toMatchObject({ title: "Hero", subtitle: "hero" });
    expect(prepare?.({ id: "not-a-section" })).toMatchObject({
      title: "not-a-section",
      subtitle: "not-a-section",
    });
    expect(prepare?.({})).toMatchObject({
      title: "(bölüm seçilmedi)",
      subtitle: "bölüm seçilmedi",
    });
  });

  it("validation keeps uniqueness as an error and warns on partial lists", () => {
    const customs: Array<{ fn: (value: unknown) => unknown; warning: boolean }> = [];
    const rule = {
      last: -1,
      unique() {
        return rule;
      },
      error() {
        return rule;
      },
      warning() {
        const recorded = customs[rule.last];
        if (recorded) recorded.warning = true;
        return rule;
      },
      custom(fn: (value: unknown) => unknown) {
        customs.push({ fn, warning: false });
        rule.last = customs.length - 1;
        return rule;
      },
    };

    expect(Array.isArray(field?.validation?.(rule))).toBe(true);
    // unique() stüdyo-gömülü; custom yalnız kısmi-liste uyarısıdır ve
    // .warning() seviyesiyle zincirlenmiş olmalı.
    expect(customs).toHaveLength(1);
    expect(customs[0]?.warning).toBe(true);

    const partial = customs[0]?.fn as (value: unknown) => unknown;
    expect(partial(undefined)).toBe(true);
    expect(partial([])).toBe(true);
    expect(partial(HOME_SECTION_IDS.map((id) => ({ _type: "homeSectionOrderItem", id })))).toBe(
      true,
    );
    const message = partial([{ id: "hero" }, { id: "cta" }]);
    expect(typeof message).toBe("string");
    expect(message).toContain(`2/${HOME_SECTION_IDS.length}`);
  });
});
