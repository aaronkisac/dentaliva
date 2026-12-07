import { describe, expect, it, vi } from "vitest";

import {
  eventAnchorId,
  fetchEventBySlug,
  fetchEvents,
  groupPastEvents,
  groupUpcomingEvents,
} from "../src/content/events";
import type { EventListItem } from "../src/content/events";

const upcoming: EventListItem = {
  title: { tr: "Yaklaşan" },
  slug: "yaklasan",
  status: "upcoming",
  startDate: "2026-12-20T18:00:00Z",
};

const later: EventListItem = {
  ...upcoming,
  title: { tr: "Daha Uzak Yaklaşan" },
  slug: "daha-uzak",
  startDate: "2027-01-15T18:00:00Z",
};

const past: EventListItem = {
  title: { tr: "Geçmiş" },
  slug: "gecmis",
  status: "past",
  startDate: "2026-01-10T18:00:00Z",
};

const older: EventListItem = {
  ...past,
  title: { tr: "Daha Eski Geçmiş" },
  slug: "daha-eski",
  startDate: "2025-06-01T18:00:00Z",
};

describe("eventAnchorId (DSN-109 — TR-duyarlı anchor id)", () => {
  it("maps Turkish letters to ASCII anchors", () => {
    expect(eventAnchorId("İstanbul")).toBe("istanbul");
    expect(eventAnchorId("Başakşehir")).toBe("basaksehir");
    expect(eventAnchorId("Doğu Anadolu")).toBe("dogu-anadolu");
    expect(eventAnchorId("2026")).toBe("2026");
  });

  it("strips stray punctuation from both ends", () => {
    expect(eventAnchorId("  --İzmir--  ")).toBe("izmir");
  });
});

describe("groupUpcomingEvents (DSN-109 — antlara bölge bölümleri)", () => {
  const istanbul = { ...upcoming, region: { tr: "İstanbul" } };
  const ankara = { ...later, region: { tr: "Ankara" } };

  it("groups by region, ungrouped first (general section)", () => {
    const groups = groupUpcomingEvents([
      istanbul,
      ankara,
      { slug: "bölgesiz", status: "upcoming" },
    ]);
    expect(groups.map((g) => g.id)).toEqual(["yaklasan", "bolge-istanbul", "bolge-ankara"]);
    expect(groups[0]?.label).toBe(""); // genel bölüm — sayfa kendi başlığını basar
    expect(groups[1]?.label).toBe("İstanbul");
    expect(groups[2]?.items).toHaveLength(1);
  });

  it("keeps DSN-108 single-section shape when no region is set", () => {
    const groups = groupUpcomingEvents([upcoming, later]);
    expect(groups).toHaveLength(1);
    expect(groups[0]?.id).toBe("yaklasan");
    expect(groups[0]?.items).toHaveLength(2);
  });

  it("never leaks past events into upcoming groups (status guard)", () => {
    const groups = groupUpcomingEvents([istanbul, past, older]);
    expect(groups.map((g) => g.id)).toEqual(["bolge-istanbul"]);
    expect(groups[0]?.items.map((e) => e.slug)).toEqual(["yaklasan"]);
  });
});

describe("groupPastEvents (DSN-109 — yıl arşivi)", () => {
  it("groups past events by year, newest year first", () => {
    const e2026 = { ...past, startDate: "2026-11-14T11:00:00Z" };
    const e2025 = { ...older, startDate: "2025-06-01T11:00:00Z" };
    const groups = groupPastEvents([e2025, e2026]);
    expect(groups.map((g) => g.id)).toEqual(["arsiv-2026", "arsiv-2025"]);
    expect(groups[0]?.label).toBe("2026");
    expect(groups[0]?.items).toHaveLength(1);
  });

  it("never leaks upcoming events into the archive (status guard)", () => {
    const groups = groupPastEvents([upcoming, { ...past, status: "upcoming" }]);
    expect(groups).toEqual([]);
  });
});

describe("events fetchers", () => {
  it("fetchEvents applies the publishable slug guard (DSN-100)", async () => {
    const client = {
      fetch: () => Promise.resolve([upcoming, { ...past, slug: "google.com" }]),
    };
    const events = await fetchEvents(client as never);
    expect(events.map((event) => event.slug)).toEqual(["yaklasan"]);
  });

  it("fetchEvents returns an empty list when the client yields null", async () => {
    const events = await fetchEvents({ fetch: () => Promise.resolve(null) } as never);
    expect(events).toEqual([]);
  });

  it("fetchEventBySlug maps a null lookup to null", async () => {
    // Not: React cache() dedupe'si yalnız render request scope'unda çalışır —
    // vitest'te iki çağrı iki fetch üretir (PRF-5 davranışı render'da geçerli).
    const fetch = vi.fn(() => Promise.resolve(null));
    const client = { fetch };
    expect(await fetchEventBySlug(client as never, "yok")).toBeNull();
    expect(await fetchEventBySlug(client as never, "yok")).toBeNull();
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});
