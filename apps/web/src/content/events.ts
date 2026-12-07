import type { SanityClient } from "@sanity/client";
import { cache } from "react";

import type { SeoObject } from "@dentaliva/seo";
import { eventBySlugQuery, eventListQuery } from "@dentaliva/sanity-schema/queries";
import { t } from "../i18n";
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
  region?: LocalizedPair;
  excerpt?: LocalizedPair;
  coverImage?: { ref?: string; alt?: LocalizedPair; lqip?: string };
}

export interface EventDetail extends EventListItem {
  body?: { tr?: PortableBlock[]; en?: PortableBlock[]; nl?: PortableBlock[] };
  gallery?: Array<{ ref?: string; alt?: LocalizedPair; lqip?: string }>;
  seo?: SeoObject | null;
}

export async function fetchEvents(client: SanityClient): Promise<EventListItem[]> {
  const list = await client.fetch<EventListItem[] | null>(eventListQuery, {});
  // DSN-100: bozuk slug'lı dokümanlar yüzeylere sızmaz (şema validator ikizi).
  return filterPublishable(list);
}

/**
 * DSN-109: antlara dental-events düzeni — sol hızlı geçiş nav'ı + bölümlü
 * ana sütun. Yaklaşanlar `region` alanına göre bölümlenir (antlara'nın
 * ülke bölümlerinin karşılığı); bölgesiz yaklaşanlar genel bölümde kalır.
 * Geçmişler startDate'ten türeyen yıla göre bölümlenir (deterministik —
 * yeni CRM alanı gerekmez). Bölgesiz veri gelirse davranış DSN-108'in
 * iki-bölüm düzenine döner (render verinin şeklini izler).
 */

/** TR-duyarlı anchor id: "İstanbul" → "istanbul", "2026" → "2026". */
export function eventAnchorId(label: string): string {
  return label
    .toLocaleLowerCase("tr")
    .replace(/ı/g, "i")
    .replace(/ş/g, "s")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Bir hızlı geçiş girişi: anchor id + etiket + sayı (nav rozeti). */
export interface EventGroup {
  /** Anchor id (eventAnchorId türetir) — bölüm ve nav eşleşir. */
  id: string;
  /** Nav ve bölüm başlığı metni. */
  label: string;
  items: EventListItem[];
}

/** Yaklaşanlar: bölgesizler önce (genel bölüm), sonra bölge sırayla (ilk görünüm). */
export function groupUpcomingEvents(events: EventListItem[]): EventGroup[] {
  const groups: EventGroup[] = [];
  const byRegion = new Map<string, EventListItem[]>();
  const ungrouped: EventListItem[] = [];
  for (const event of events) {
    if (event.status === "past") continue;
    const region = t(event.region);
    if (region) {
      const bucket = byRegion.get(region) ?? [];
      bucket.push(event);
      byRegion.set(region, bucket);
    } else {
      ungrouped.push(event);
    }
  }
  if (ungrouped.length > 0) {
    groups.push({ id: "yaklasan", label: "", items: ungrouped });
  }
  for (const [region, items] of byRegion) {
    groups.push({ id: `bolge-${eventAnchorId(region)}`, label: region, items });
  }
  return groups;
}

/** Geçmişler: startDate yılına göre desc (en yeni yıl başta). */
export function groupPastEvents(events: EventListItem[]): EventGroup[] {
  const byYear = new Map<string, EventListItem[]>();
  for (const event of events) {
    if (event.status !== "past") continue;
    const year = event.startDate ? String(new Date(event.startDate).getFullYear()) : "?";
    const bucket = byYear.get(year) ?? [];
    bucket.push(event);
    byYear.set(year, bucket);
  }
  return [...byYear]
    .sort((a, b) => Number(b[0]) - Number(a[0]))
    .map(([year, items]) => ({ id: `arsiv-${eventAnchorId(year)}`, label: year, items }));
}

/** generateMetadata + detay sayfası aynı isteği paylaşır (React cache). */
export const fetchEventBySlug = cache(
  async (client: SanityClient, slug: string): Promise<EventDetail | null> => {
    const result = await client.fetch<EventDetail | null>(eventBySlugQuery, { slug });
    return result ?? null;
  },
);
