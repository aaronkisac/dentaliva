/**
 * DSN-105: anasayfa bölüm id'leri TEK KAYNAK — web tarafındaki composition
 * filtresi (config-types) ve Studio'daki hiddenSections seçenek listesi
 * (clinic home-page şeması) buradan türetilir. İki elle-senkron listeden
 * biri kaydığı zaman bölüm sessizce hiç gizlenemiyordu; şimdi desync
 * tip seviyesinde imkânsız.
 */

/** Composition motorunun tanıdığı bölüm id'leri (sıra v1 konvansiyonu). */
export const HOME_SECTION_IDS = [
  "hero",
  "ticker",
  "trustStrip",
  "quickServices",
  "about",
  "treatmentPaths",
  "videoTestimonials",
  "reviewForm",
  "howItWorks",
  "decisionModules",
  "travelStay",
  "aftercare",
  "reviews",
  "mediaEmbeds",
  "clinics",
  "gallery",
  "onceSonra",
  "doctors",
  "faq",
  "cta",
] as const;

export type HomeSectionId = (typeof HOME_SECTION_IDS)[number];

/** Studio'daki hiddenSections seçenek başlıkları (com/tr stüdyo dili). */
export const HOME_SECTION_TITLES: Record<HomeSectionId, string> = {
  hero: "Hero",
  ticker: "Hizmet şeridi",
  trustStrip: "Güven şeridi",
  quickServices: "Hizmetler carousel'i",
  about: "Hakkında",
  treatmentPaths: "Tedavi yolları",
  videoTestimonials: "Video yorumlar",
  reviews: "Hasta yorumları",
  mediaEmbeds: "Medya gömüleri (YouTube / Instagram)",
  clinics: "Üç klinik",
  gallery: "Fotoğraf galerisi",
  onceSonra: "Önce/Sonra vakalar",
  doctors: "Ekip",
  reviewForm: "Ön değerlendirme formu",
  howItWorks: "Nasıl işler",
  decisionModules: "Karar modülleri",
  travelStay: "Seyahat ve konaklama",
  aftercare: "Tedavi sonrası bakım",
  faq: "SSS",
  cta: "CTA bandı",
};

/** Studio hiddenSections options.list — şema options'ı buradan türetilir. */
export const HOME_SECTION_OPTIONS: Array<{ title: string; value: HomeSectionId }> =
  HOME_SECTION_IDS.map((id) => ({ title: HOME_SECTION_TITLES[id], value: id }));

/**
 * DSN-120: CRM'deki sectionsOrder artık obje üyeli sürükle-bırak listesi
 * (homeSectionOrderItem {id} — Sanity'de object üyeli diziler natif olarak
 * sürüklenebilir). Dataset'te eski string üyeli veri de bulunabilir; her iki
 * şekli id dizisine indirger, boş/tanımsız üyeleri atlar. Boş etkin sonuç →
 * null (kod sırası korunur — orderedHomeSections'ın "boş/null → config
 * sırası" sözleşmesiyle aynı).
 */
export function normalizeHomeSectionOrder(
  value: ReadonlyArray<unknown> | null | undefined,
): string[] | null {
  if (!Array.isArray(value) || value.length === 0) return null;
  const ids = value
    .map((item) => {
      if (typeof item === "string") return item;
      if (item && typeof item === "object") {
        const id = (item as { id?: unknown }).id;
        return typeof id === "string" ? id : "";
      }
      return "";
    })
    .filter((id) => id.length > 0);
  return ids.length > 0 ? ids : null;
}

/**
 * DSN-114: CRM'den gelen bölüm sırasını (homePage.sectionsOrder) site config
 * sırasıyla birleştirir. Kurallar:
 * - dataOrder boş/null → configOrder aynen (alan unset/null: bugünkü davranış).
 * - configOrder'da olmayan id'ler düşer — bilinmeyen veya bayrakla budanmış
 *   bölüm render motoruna hiç ulaşamaz (bölüm geri getirilemez).
 * - tekrarlanan id tekilleşir (ilk geçtiği yerde kalır).
 * - configOrder'da olup listede eksik kalan bölümler config sırasıyla sona
 *   eklenir — editör listeyi yarım bırakırsa hiçbir bölüm kaybolmaz.
 */
export function orderedHomeSections(
  configOrder: readonly HomeSectionId[],
  dataOrder: readonly string[] | null | undefined,
): HomeSectionId[] {
  if (!dataOrder || dataOrder.length === 0) return [...configOrder];
  const configSet = new Set(configOrder);
  const placed = new Set<HomeSectionId>();
  const ordered: HomeSectionId[] = [];
  for (const id of dataOrder) {
    const section = id as HomeSectionId;
    if (!configSet.has(section) || placed.has(section)) continue;
    placed.add(section);
    ordered.push(section);
  }
  for (const id of configOrder) {
    if (!placed.has(id)) ordered.push(id);
  }
  return ordered;
}
