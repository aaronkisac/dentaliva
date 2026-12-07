import { describe, expect, it, vi } from "vitest";

import { fetchEventBySlug, fetchEvents, splitEvents } from "../src/content/events";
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

describe("splitEvents (#429)", () => {
  it("splits by status: upcoming asc (GROQ order kept), past desc (reversed)", () => {
    // GROQ listesi startDate asc gelir — fixture da asc sırada.
    const { upcoming: up, past: pa } = splitEvents([older, past, upcoming, later]);
    expect(up.map((event) => event.slug)).toEqual(["yaklasan", "daha-uzak"]);
    expect(pa.map((event) => event.slug)).toEqual(["gecmis", "daha-eski"]);
  });

  it("treats a missing status as upcoming (conservative default)", () => {
    const { upcoming: up, past: pa } = splitEvents([{ slug: "statussz" }]);
    expect(up).toHaveLength(1);
    expect(pa).toHaveLength(0);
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
