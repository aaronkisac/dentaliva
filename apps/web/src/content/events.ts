import type { SanityClient } from "@sanity/client";
import { cache } from "react";

import type { SeoObject } from "@dentaliva/seo";
import { eventBySlugQuery, eventListQuery } from "@dentaliva/sanity-schema/queries";
import { filterPublishable } from "./publishable-slug";
import type { LocalizedPair } from "./home";
import type { PortableBlock } from "./blog";

/** #429: etkinlik kartı/lookup projeksiyonu (eventListQuery ile birebir). */
export interface EventListItem {
  title?: LocalizedPair;
  slug?: string;
  status?: "upcoming" | "past";
  startDate?: string;
  location?: LocalizedPair;
  excerpt?: LocalizedPair;
  coverImage?: { ref?: string; alt?: LocalizedPair; lqip?: string };
}

export interface EventDetail extends EventListItem {
  body?: { tr?: PortableBlock[]; en?: PortableBlock[]; nl?: PortableBlock[] };
  gallery?: Array<{ ref?: string; alt?: LocalizedPair; lqip?: string }>;
  seo?: SeoObject | null;
}

export interface EventCollections {
  /** Yaklaşanlar: en yakın tarih başta (asc). */
  upcoming: EventListItem[];
  /** Geçmişler: en yeni başta (desc) — antlara'nın "We were here" arşivi. */
  past: EventListItem[];
}

/**
 * status'e göre iki listeye ayırır + her listeyi kendi doğal sırasına koyar.
 * GROQ listesi startDate asc gelir; yaklaşıkan o sıra korunur, geçmişler
 * ters çevrilir (liste sayfasının bölüm sıraları buradan — saf, test edilebilir).
 */
export function splitEvents(events: EventListItem[]): EventCollections {
  const upcoming: EventListItem[] = [];
  const past: EventListItem[] = [];
  for (const item of events) {
    (item.status === "past" ? past : upcoming).push(item);
  }
  return { upcoming, past: past.reverse() };
}

export async function fetchEvents(client: SanityClient): Promise<EventListItem[]> {
  const list = await client.fetch<EventListItem[] | null>(eventListQuery, {});
  // DSN-100: bozuk slug'lı dokümanlar yüzeylere sızmaz (şema validator ikizi).
  return filterPublishable(list);
}

/** generateMetadata + detay sayfası aynı isteği paylaşır (React cache). */
export const fetchEventBySlug = cache(
  async (client: SanityClient, slug: string): Promise<EventDetail | null> => {
    const result = await client.fetch<EventDetail | null>(eventBySlugQuery, { slug });
    return result ?? null;
  },
);
