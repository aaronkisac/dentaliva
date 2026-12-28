import type { SanityClient } from "@sanity/client";

import type { SeoObject } from "@dentaliva/seo";

import type { LocalizedPair } from "./home";

export interface LegalPageContent {
  title?: LocalizedPair;
  body?: LocalizedPair;
  /** DSN-113: yasal sayfa meta bloğu — boşken page-strings fallback. */
  seo?: SeoObject | null;
}

async function fetchJson<T>(
  client: SanityClient,
  query: string,
  params?: Record<string, string>,
): Promise<T> {
  const result: unknown = await client.fetch(query, params);
  return result as T;
}

export async function fetchLegalPageBySlug(
  client: SanityClient,
  slug: string,
): Promise<LegalPageContent | null> {
  const query = `*[_type == "legalPage" && slug.current == $slug][0]{ title, body, seo }`;
  return fetchJson<LegalPageContent | null>(client, query, { slug });
}
