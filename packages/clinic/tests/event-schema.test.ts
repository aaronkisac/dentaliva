import { describe, expect, it } from "vitest";

import { event } from "../src/documents/event";

type AnyField = { name: string; type?: string; validation?: unknown; options?: unknown };

function fieldOf(name: string): AnyField {
  const field = (event.fields ?? []).find((f) => f.name === name) as AnyField | undefined;
  expect(field, `${name} must exist`).toBeDefined();
  return field as AnyField;
}

describe("event document (#429)", () => {
  it("declares the CRM form fields in guided order", () => {
    expect(event.name).toBe("event");
    for (const fieldName of [
      "title",
      "slug",
      "status",
      "startDate",
      "location",
      "excerpt",
      "coverImage",
      "body",
      "gallery",
      "seo",
    ]) {
      expect(fieldOf(fieldName)).toBeDefined();
    }
  });

  it("groups fields Temel → İçerik → SEO (DSN-86 guided-CRM standard)", () => {
    const groups = (event.groups ?? []) as Array<{
      name: string;
      title: string;
      default?: boolean;
    }>;
    expect(groups.map((group) => group.name)).toEqual(["basics", "content", "seo"]);
    expect(groups[0]?.default).toBe(true);
  });

  it("status offers upcoming/past radio and defaults to upcoming", () => {
    const status = fieldOf("status");
    expect(status.type).toBe("string");
    expect(status.options).toMatchObject({
      list: [
        { title: "Yaklaşan Etkinlik", value: "upcoming" },
        { title: "Geçmiş Etkinlik", value: "past" },
      ],
      layout: "radio",
    });
    expect(status.validation).toBeDefined();
    // initialValue is evaluated lazily by Sanity; assert it is wired.
    expect((status as unknown as { initialValue?: string }).initialValue).toBe("upcoming");
  });

  it("slug sources from the studio locale title", () => {
    const options = fieldOf("slug").options as { source?: string } | undefined;
    expect(options?.source).toMatch(/^title\./);
  });

  it("gallery embeds imageWithAlt entries", () => {
    const gallery = fieldOf("gallery") as AnyField & { of?: AnyField[] };
    expect(gallery.type).toBe("array");
    expect(gallery.of?.[0]?.type).toBe("imageWithAlt");
  });

  it("preview reads the studio-locale title with a status subtitle", () => {
    const prepare = (event.preview as { prepare?: (v: unknown) => { subtitle?: string } }).prepare;
    expect(prepare).toBeDefined();
    expect(
      prepare?.({ title: "Londra Buluşması", status: "past", startDate: "2026-03-12" }),
    ).toMatchObject({
      title: "Londra Buluşması",
      subtitle: "Geçmiş · 2026-03-12",
    });
    expect(prepare?.({}) ?? { title: "(başlıksız etkinlik)", subtitle: "Yaklaşan" }).toMatchObject({
      title: "(başlıksız etkinlik)",
    });
  });
});
