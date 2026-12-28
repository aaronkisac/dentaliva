import { t } from "./i18n";

import type { ListingSeoKey, SiteCopy } from "./content/site-copy";

export interface ListingSeo {
  title?: string;
  description?: string;
}

/**
 * DSN-113: siteCopy'deki statik/liste sayfası meta çiftini aktif sitenin
 * dilinde çözümler. Boş alanlar sonuçta yer almaz — çağıran taraf page-strings
 * fallback'ine düşer (fallback zinciri boş CMS'te de sayfayı çalışır tutar).
 * Meta çıktısındaki öndeki/sondaki boşluklar anlamsız olduğundan kırpılır.
 */
export function listingSeo(copy: SiteCopy | null, key: ListingSeoKey): ListingSeo {
  const pair = copy?.seo?.[key];
  const title = t(pair?.title).trim();
  const description = t(pair?.description).trim();
  return {
    ...(title ? { title } : {}),
    ...(description ? { description } : {}),
  };
}
