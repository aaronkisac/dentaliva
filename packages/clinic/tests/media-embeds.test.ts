import { describe, expect, it } from "vitest";

import { homePage } from "../src/documents/home-page";

// DSN-111: ana sayfa medya gömüleri (YouTube/Instagram) — CRM dizisi,
// platform-duyarlı adres doğrulaması, öge bazlı Gizle, preview durumu.

type AnyField = { name?: string; type?: string; validation?: unknown; options?: unknown };

function mediaEmbedsField(): AnyField & { of?: Array<Record<string, unknown>> } {
  const field = (homePage.fields ?? []).find((f) => (f as AnyField).name === "mediaEmbeds") as
    (AnyField & { of?: Array<Record<string, unknown>> }) | undefined;
  expect(field, "mediaEmbeds field must exist").toBeDefined();
  return field as AnyField & { of?: Array<Record<string, unknown>> };
}

function embedObject(): {
  fields?: Array<{
    name?: string;
    type?: string;
    validation?: unknown;
    options?: unknown;
    initialValue?: unknown;
  }>;
} {
  const member = mediaEmbedsField().of?.[0] as
    | {
        fields?: Array<{
          name?: string;
          type?: string;
          validation?: unknown;
          options?: unknown;
          initialValue?: unknown;
        }>;
      }
    | undefined;
  expect(member, "mediaEmbed object must exist").toBeDefined();
  return member as {
    fields?: Array<{
      name?: string;
      type?: string;
      validation?: unknown;
      options?: unknown;
      initialValue?: unknown;
    }>;
  };
}

function embedField(name: string) {
  const field = (embedObject().fields ?? []).find((f) => f.name === name);
  expect(field, `${name} must exist`).toBeDefined();
  return field as {
    name?: string;
    type?: string;
    validation?: unknown;
    options?: unknown;
    initialValue?: unknown;
  };
}

/** custom doğrulayıcıyı yakalayan sahte Rule — davranış testi için. */
function captureCustom(validation: unknown) {
  let captured: ((value: unknown, context: unknown) => unknown) | null = null;
  const rule: unknown = new Proxy(
    {},
    {
      get: (_target, prop) =>
        prop === "custom"
          ? (fn: (value: unknown, context: unknown) => unknown) => {
              captured = fn;
              return rule;
            }
          : () => rule,
    },
  );
  (validation as (rule: unknown) => unknown)(rule);
  const validate = captured as unknown as (value: unknown, context: unknown) => unknown;
  expect(validate, "validation must register a custom validator").toBeDefined();
  return validate;
}

describe("homePage.mediaEmbeds (DSN-111)", () => {
  it("declares the CRM array with platform/url/caption/hidden fields", () => {
    const array = mediaEmbedsField();
    expect(array.type).toBe("array");
    expect(array.validation).toBeDefined(); // max 12 kapısı kurulu
    for (const fieldName of ["platform", "url", "caption", "hidden"]) {
      expect(embedField(fieldName), fieldName).toBeDefined();
    }
    expect(embedField("url").type).toBe("url");
    expect(embedField("caption").type).toBe("localeString");
    expect(embedField("hidden").type).toBe("boolean");
  });

  it("offers the youtube/instagram dropdown and defaults to youtube", () => {
    const platform = embedField("platform");
    expect(platform.options).toMatchObject({
      list: [
        { title: "YouTube videosu", value: "youtube" },
        { title: "Instagram gönderisi / reels", value: "instagram" },
      ],
    });
    expect(platform.initialValue).toBe("youtube");
  });

  it("validates the url per platform (accepts watch URL and bare id)", () => {
    const validate = captureCustom(embedField("url").validation);
    expect(
      validate("https://www.youtube.com/watch?v=dQw4w9WgXcQ", { parent: { platform: "youtube" } }),
    ).toBe(true);
    expect(validate("dQw4w9WgXcQ", { parent: { platform: "youtube" } })).toBe(true);
  });

  it("rejects platform-mismatched and unrecognizable urls with a guided message", () => {
    const validate = captureCustom(embedField("url").validation);
    const wrongHost = validate("https://www.instagram.com/p/CxYz1234567/", {
      parent: { platform: "youtube" },
    });
    expect(typeof wrongHost).toBe("string");
    expect(wrongHost).toContain("YouTube");

    const badInstagram = validate("https://www.instagram.com/dentaliva/", {
      parent: { platform: "instagram" },
    });
    expect(typeof badInstagram).toBe("string");
    expect(badInstagram).toContain("Instagram");

    expect(validate("", { parent: { platform: "youtube" } })).toContain("YouTube");
    // Bilinmeyen platform — kural platform seçilmeden çalışmaz (required zaten yakalar).
    expect(validate("https://youtu.be/dQw4w9WgXcQ", { parent: {} })).toContain("YouTube");
  });

  it("preview reports recognition status and caption fallback", () => {
    const prepare = (
      mediaEmbedsField().of?.[0] as {
        preview?: { prepare?: (v: unknown) => Record<string, unknown> };
      }
    ).preview?.prepare as (v: unknown) => Record<string, unknown>;
    expect(
      // prepare, select projeksiyonu SONRASI şekli alır (caption çözülmüş string).
      prepare({ platform: "youtube", url: "https://youtu.be/dQw4w9WgXcQ", caption: "Klinik turu" }),
    ).toMatchObject({ title: "Klinik turu", subtitle: "YouTube · adres tanındı" });
    expect(
      prepare({ platform: "instagram", url: "https://www.instagram.com/p/CxYz1234567/" }),
    ).toMatchObject({
      title: "(başlıksız medya)",
      subtitle: "Instagram · adres tanındı",
    });
    expect(prepare({ platform: "youtube", url: "https://example.com/x" })).toMatchObject({
      subtitle: "YouTube · adres TANINMADI",
    });
    expect(prepare({ platform: "youtube" })).toMatchObject({
      subtitle: "YouTube · adres girilmedi",
    });
  });
});
