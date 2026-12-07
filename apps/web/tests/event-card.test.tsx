import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// next/image özel loader'ı vitest ortamında yok — blog-card testindeki
// sızdırmaz ikame deseni.
vi.mock("next/image", () => ({
  default: function MockImage(props: { src?: string; alt?: string; className?: string }) {
    return <img src={props.src} alt={props.alt} className={props.className} />;
  },
}));

import { EventCard, formatEventDate } from "../components/event-card";
import type { EventListItem } from "../src/content/events";

const base: EventListItem = {
  title: { tr: "Londra Gülüş Buluşması", en: "London Smile Meet-up" },
  slug: "londra-gulus-bulusmasi",
  status: "upcoming",
  startDate: "2026-03-12T18:00:00Z",
  location: { tr: "Londra, Birleşik Krallık" },
  excerpt: { tr: "Yüz yüze gülüş görüşmeleri." },
};

const withImage: EventListItem = {
  ...base,
  coverImage: { ref: "image-abc-1200x800-jpg", alt: { tr: "Etkinlik fotoğrafı" } },
};

describe("formatEventDate", () => {
  it("formats in the site locale, long month", () => {
    expect(formatEventDate("2026-03-12T18:00:00Z", "tr")).toContain("Mart");
    expect(formatEventDate("2026-03-12T18:00:00Z", "en")).toContain("March");
  });
});

describe("EventCard (#429 — DSN-107 kart yüzeyi)", () => {
  const render = (event: EventListItem, detailLabel?: string) =>
    renderToStaticMarkup(<EventCard event={event} detailLabel={detailLabel} />);

  it("wraps the whole card in a single link and uses the cover alt", () => {
    const html = render(withImage, "Detay");
    expect(html).toContain('href="/etkinliklerimiz/londra-gulus-bulusmasi"');
    expect(html).toContain('alt="Etkinlik fotoğrafı"');
    expect((html.match(/<a /g) ?? []).length).toBe(1);
    expect(html).toContain("Detay");
  });

  it("carries the canonical card surface + hover:no-underline lock (DSN-107)", () => {
    const html = render(withImage);
    expect(html).toContain("rounded-[4px] border border-[var(--dvn-line-soft)] bg-white p-5");
    expect(html).toContain("hover:no-underline");
    // DSN-107: tek bilinçli alt çizgi group-hover'lı Detay etiketindedir —
    // kart yüzeyinde sızıntı hover:underline YOK.
    expect(html).not.toMatch(/(?<![\w-])hover:underline(?![\w-])/);
  });

  it("renders the date · location byline", () => {
    const html = render(base);
    expect(html).toContain("Mart");
    expect(html).toContain("Londra, Birleşik Krallık");
  });

  it("falls back to a navy date tile when the event has no cover", () => {
    const html = render(base);
    expect(html).not.toContain("<img");
    expect(html).toContain("12");
  });
});
