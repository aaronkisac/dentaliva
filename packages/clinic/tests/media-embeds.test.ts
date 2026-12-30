import { describe, expect, it } from "vitest";

import { homePage } from "../src/documents/home-page";

// DSN-116 (issue #451): YouTube/Instagram AYRI listeler + liste başına
// anasayfa limiti — Aaron'ın "bunlari ayiralim" isteği. Platform-duyarlı
// adres doğrulaması, öge bazlı Gizle ve preview durumu korunur.

type AnyField = { name?: string; type?: string; validation?: unknown; options?: unknown };

function fieldNamed(name: string):
  | (AnyField & {
      of?: Array<Record<string, unknown>>;
      initialValue?: unknown;
    })
  | undefined {
  return (homePage.fields ?? []).find((f) => (f as AnyField).name === name);
}

function itemField(arrayName: "videoEmbeds" | "instagramEmbeds", itemName: string) {
  const array = fieldNamed(arrayName);
  expect(array, `${arrayName} field must exist`).toBeDefined();
  const member = array!.of?.[0] as
    | {
        fields?: Array<{
          name?: string;
          type?: string;
          validation?: unknown;
          initialValue?: unknown;
        }>;
      }
    | undefined;
  expect(member, `${arrayName} object must exist`).toBeDefined();
  const field = (member!.fields ?? []).find((f) => f.name === itemName);
  expect(field, `${arrayName}.${itemName} must exist`).toBeDefined();
  return field as { name?: string; type?: string; validation?: unknown; initialValue?: unknown };
}

function hasItemField(arrayName: "videoEmbeds" | "instagramEmbeds", itemName: string): boolean {
  const array = fieldNamed(arrayName)!;
  const member = array.of?.[0] as { fields?: Array<{ name?: string }> } | undefined;
  return (member?.fields ?? []).some((f) => f.name === itemName);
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

describe("homePage.videoEmbeds / instagramEmbeds (DSN-116)", () => {
  it("splits the CRM into two platform arrays and drops the mixed mediaEmbeds field", () => {
    expect(fieldNamed("videoEmbeds")).toBeDefined();
    expect(fieldNamed("instagramEmbeds")).toBeDefined();
    expect(fieldNamed("mediaEmbeds")).toBeUndefined();
    const videos = fieldNamed("videoEmbeds")!;
    expect(videos.type).toBe("array");
    expect(videos.validation).toBeDefined(); // max 12 kapısı kurulu
    expect(fieldNamed("instagramEmbeds")!.type).toBe("array");
  });

  it("declares url/caption/hidden on both items — no platform dropdown anymore", () => {
    for (const arrayName of ["videoEmbeds", "instagramEmbeds"] as const) {
      for (const fieldName of ["url", "caption", "hidden"]) {
        expect(itemField(arrayName, fieldName), `${arrayName}.${fieldName}`).toBeDefined();
      }
      expect(itemField(arrayName, "url").type).toBe("url");
      expect(itemField(arrayName, "caption").type).toBe("localeString");
      expect(itemField(arrayName, "hidden").type).toBe("boolean");
      expect(hasItemField(arrayName, "platform")).toBe(false);
    }
  });

  it("adds the CRM-managed cover poster to Instagram items only (DSN-117)", () => {
    const poster = itemField("instagramEmbeds", "poster");
    expect(poster.type).toBe("imageWithAlt"); // kapak + zorunlu alt (CRM'den yönetilir)
    expect(hasItemField("videoEmbeds", "poster")).toBe(false);
  });

  it("validates videoEmbeds urls as YouTube only (watch url and bare id pass)", () => {
    const validate = captureCustom(itemField("videoEmbeds", "url").validation);
    expect(validate("https://www.youtube.com/watch?v=dQw4w9WgXcQ", { parent: {} })).toBe(true);
    expect(validate("dQw4w9WgXcQ", { parent: {} })).toBe(true);
    const wrongHost = validate("https://www.instagram.com/p/CxYz1234567/", { parent: {} });
    expect(typeof wrongHost).toBe("string");
    expect(wrongHost).toContain("YouTube");
    expect(validate("", { parent: {} })).toContain("YouTube");
  });

  it("validates instagramEmbeds urls as Instagram posts/reels only", () => {
    const validate = captureCustom(itemField("instagramEmbeds", "url").validation);
    expect(validate("https://www.instagram.com/p/CxYz1234567/", { parent: {} })).toBe(true);
    expect(validate("https://www.instagram.com/reel/DHdvjipK0-G", { parent: {} })).toBe(true);
    const wrongHost = validate("https://www.youtube.com/watch?v=dQw4w9WgXcQ", { parent: {} });
    expect(typeof wrongHost).toBe("string");
    expect(wrongHost).toContain("Instagram");
  });

  it("adds the per-list homepage limits with guarded ranges", () => {
    const videoLimit = fieldNamed("videoEmbedsLimit");
    expect(videoLimit, "videoEmbedsLimit must exist").toBeDefined();
    expect(videoLimit!.type).toBe("number");
    expect(videoLimit!.initialValue).toBe(3);

    const instagramLimit = fieldNamed("instagramEmbedsLimit");
    expect(instagramLimit, "instagramEmbedsLimit must exist").toBeDefined();
    expect(instagramLimit!.type).toBe("number");
    expect(instagramLimit!.initialValue).toBe(1);
  });

  it("preview reports recognition status for both platforms", () => {
    const prepareOf = (arrayName: "videoEmbeds" | "instagramEmbeds") =>
      (
        fieldNamed(arrayName)!.of?.[0] as {
          preview?: { prepare?: (v: unknown) => Record<string, unknown> };
        }
      ).preview?.prepare as (v: unknown) => Record<string, unknown>;

    expect(
      // prepare, select projeksiyonu SONRASI şekli alır (caption çözülmüş string).
      prepareOf("videoEmbeds")({ url: "https://youtu.be/dQw4w9WgXcQ", caption: "Klinik turu" }),
    ).toMatchObject({ title: "Klinik turu", subtitle: "YouTube · adres tanındı" });
    expect(prepareOf("videoEmbeds")({ url: "https://example.com/x" })).toMatchObject({
      subtitle: "YouTube · adres TANINMADI",
    });
    expect(prepareOf("videoEmbeds")({})).toMatchObject({
      title: "(başlıksız video)",
      subtitle: "YouTube · adres girilmedi",
    });
    expect(
      prepareOf("instagramEmbeds")({ url: "https://www.instagram.com/p/CxYz1234567/" }),
    ).toMatchObject({ title: "(başlıksız gönderi)", subtitle: "Instagram · adres tanındı" });
  });
});
