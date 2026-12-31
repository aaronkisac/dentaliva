import { defineQuery } from "groq";

/** Singleton dokümanlar ve site çapında veriler. */
export const siteSettingsQuery = defineQuery(`*[_type == "siteSettings"][0]`);

export const siteCopyQuery = defineQuery(`*[_type == "siteCopy"][0]{
  footer,
  sectionHeadings,
  // DSN-113: statik/liste sayfası meta'ları — boş alanlar page-strings'e düşer.
  seo,
  faq,
  heroTrust,
  ui,
  navMenu[]{
    heading,
    headingPage->{ name, "slug": slug.current },
    treatments[]->{ name, "slug": slug.current }
  }
}`);

export const branchBySlugQuery = defineQuery(
  `*[_type == "branch" && slug.current == $slug][0]{
    name,
    "slug": slug.current,
    address,
    phone,
    hours,
    mapUrl,
    mapEmbedUrl,
    geo,
    image { "ref": asset._ref, alt },
    // DSN-73: galeri referansları — []-> öğe başına deref (bkz. misc.ts).
    "gallery": gallery[]->{ "ref": photo.asset._ref, "alt": photo.alt, "lqip": photo.asset->metadata.lqip, "category": category },
    // DSN-77: orijinal şube sayfalarındaki gövde metinleri (blog deseninde).
    body,
    seo
  }`,
);

export const homePageQuery = defineQuery(`*[_type == "homePage"][0]{
  hero { ..., image { ..., alt, "lqip": asset->metadata.lqip },
    // DSN-84: sağ kart görselleri — boş dizi full-bleed fallback'e döner.
    "sideImages": sideImages[]{ "ref": asset._ref, alt, "lqip": asset->metadata.lqip },
    // DSN-89: dönüşümlü banner'lar — boş dizi hero'yu mevcut davranışında bırakır.
    // DSN-90: highlight + calloutTitle Medilo varyantının alanları.
    interval,
    "banners": banners[]{ variant, eyebrow, headline, body, highlight, calloutTitle,
      "image": image { ..., alt, "lqip": asset->metadata.lqip },
      "sideImages": sideImages[]{ "ref": asset._ref, alt, "lqip": asset->metadata.lqip }
    }
  },
  // DSN-113: anasayfa meta bloğu — boşken ana sayfa meta'sı fallback'ten gelir.
  seo,
  quickServiceLinks[]->{ name, "slug": slug.current, summary, heroImage { "ref": asset._ref, alt, "lqip": asset->metadata.lqip } },
  trustStrip { rating, ratingLabel, items },
  treatmentPaths[]{
    headline,
    subline,
    image { "ref": asset._ref, alt, "lqip": asset->metadata.lqip },
    treatment->{ name, "slug": slug.current }
  },
  reviewForm { steps, note },
  howItWorks { steps },
  decisionModules[@.hidden != true]{
    eyebrow,
    heading,
    body,
    image { "ref": asset._ref, alt, "lqip": asset->metadata.lqip },
    youtubeId,
    options[]{ title, text, treatment->{ name, "slug": slug.current } },
    ctaTreatment->{ name, "slug": slug.current }
  },
  travelStay { checklist, image { "ref": asset._ref, alt, "lqip": asset->metadata.lqip } },
  aftercare { normal, urgent, contactNote },
  about { ..., image { ..., alt, "lqip": asset->metadata.lqip } },
  stats,
  gallery[]{ "asset": { "_ref": asset._ref }, "alt": alt, "lqip": asset->metadata.lqip },
  homeGallery[]{ "asset": { "_ref": asset._ref }, "alt": alt, "lqip": asset->metadata.lqip },
  onceSonraGallery[]{ "asset": { "_ref": asset._ref }, "alt": alt, "lqip": asset->metadata.lqip },
  // DSN-56: [@.hidden != true] — dizi öğesinde hidden unset/false ise geçer.
  onceSonraCases[@.hidden != true]{
    before { "ref": asset._ref, alt, "lqip": asset->metadata.lqip },
    after { "ref": asset._ref, alt, "lqip": asset->metadata.lqip },
    title,
    text,
    meta,
    treatment->{ name, "slug": slug.current }
  },
  // DSN-84: vitrin hekimleri seçkisi — boşsa hekim listesinin ilk 4'ü.
  teamSection {
    eyebrow, heading, text, ctaLabel,
    "doctors": doctors[]->{ name, "slug": slug.current, title, "photo": { "ref": photo.asset._ref, "alt": photo.alt }, "lqip": photo.asset->metadata.lqip }
  },
  cta,
  // DSN-116: iki ayrı liste — YouTube ızgarası + Instagram şeridi. Öge bazlı
  // Gizle [@.hidden != true] (DSN-56 deseni) korunur; dizi sırası sayfa
  // sırasıdır (Studio sürükle-bırak). Limit alanlarını web splitByLimit ile
  // uygular (alan boşsa web fallback'i devreye girer).
  "videoEmbeds": videoEmbeds[@.hidden != true]{ url, caption },
  "videoEmbedsLimit": videoEmbedsLimit,
  // DSN-117: poster deref — kapak doluysa IG kartı kapak-üstü başlıkla
  // tıkla-oynat facade olur (YouTube kart dili); boşsa iframe + alt bandı.
  "instagramEmbeds": instagramEmbeds[@.hidden != true]{ url, caption, "poster": poster { "ref": asset._ref, alt, "lqip": asset->metadata.lqip } },
  "instagramEmbedsLimit": instagramEmbedsLimit,
  hiddenSections,
  // DSN-114: CRM bölüm sırası — boş/null ise site config sırası aynen geçerli.
  sectionsOrder
}`);
