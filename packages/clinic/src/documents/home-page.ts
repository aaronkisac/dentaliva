import { defineField, defineType } from "sanity";

import {
  HOME_SECTION_IDS,
  HOME_SECTION_OPTIONS,
  HOME_SECTION_TITLES,
} from "@dentaliva/config/home-sections";
import type { HomeSectionId } from "@dentaliva/config/home-sections";
import { studioLocale } from "@dentaliva/sanity-schema";
import { parseMediaEmbedUrl } from "@dentaliva/sanity-schema/media-url";

/** Singleton: home page section content (section order comes from site config). */
export const homePage = defineType({
  name: "homePage",
  title: "Ana Sayfa",
  type: "document",
  fields: [
    defineField({
      name: "hero",
      title: "Hero",
      // DSN-118 (issue #455): Aaron "CRM'de bölümleri alt alta görmek sıkıcı
      // ve uzun" — bölüm objeleri katlanmış başlar (seo/pageSeoPair deseni);
      // Sanity bu seçeneği object alanlarda destekler, array alanlarda yok.
      options: { collapsible: true, collapsed: true },
      type: "object",
      fields: [
        // DSN-84: doküman #01 — split hero copy bloğu.
        { name: "eyebrow", title: "Üst etiket", type: "localeString" },
        { name: "headline", title: "Başlık", type: "localeString" },
        { name: "subline", title: "Alt başlık", type: "localeText" },
        { name: "body", title: "Gövde metni", type: "localeText" },
        { name: "image", type: "imageWithAlt" },
        {
          // DSN-84: doküman #01 — sağdaki klinik/planlama fotoğraf dizisi.
          // Boşken bölüm tam-bleed tek fotoğraf davranışına döner.
          name: "sideImages",
          title: "Sağ kart görselleri (0-2)",
          type: "array",
          validation: (rule) => rule.max(2),
          of: [{ type: "imageWithAlt" }],
        },
        {
          // DSN-89: dönüşümlü hero banner'ları. Dizi doluysa hero banner'lar
          // arasında otomatik geçiş yapar (ok/nokta yok; süre interval alanı);
          // boşken hero mevcut davranışını korur (eu/nl güvenli).
          name: "banners",
          title: "Hero banner'ları (0-5)",
          description:
            "Birden fazla banner girerseniz hero bunlar arasında otomatik geçiş yapar. Her banner'da tasarım versiyonu seçilir; forma yalnız o versiyonun alanları gelir. Yeni versiyonlar ileride bu listeye eklenir.",
          type: "array",
          validation: (rule) => rule.max(5).error("En fazla 5 hero banner girilebilir."),
          of: [
            {
              type: "object",
              name: "heroBanner",
              fields: [
                {
                  // Varyant formu şekillendirir; render verinin şeklini izler
                  // (split'te sideImages, full-bleed/medilo'da image doludur).
                  name: "variant",
                  title: "Tasarım versiyonu",
                  type: "string",
                  options: {
                    list: [
                      {
                        title: "Split — başlık + sağ fotoğraf kartları (mevcut tasarım)",
                        value: "split",
                      },
                      { title: "Tam ekran — v1 full-bleed fotoğraf + zoom", value: "full-bleed" },
                      {
                        // DSN-90: Medilo referansı — beyaz kart + tam ekran foto.
                        title: "Medilo — beyaz kart + tam ekran fotoğraf",
                        value: "medilo",
                      },
                    ],
                  },
                  initialValue: "split",
                },
                { name: "eyebrow", title: "Üst etiket", type: "localeString" },
                {
                  name: "headline",
                  title: "Başlık",
                  type: "localeString",
                  validation: (rule) => rule.required(),
                },
                { name: "body", title: "Gövde metni", type: "localeText" },
                {
                  // DSN-90: Medilo varyantının vurgulu kelimesi — altın altı
                  // çizili basılır; başlıkta geçmiyorsa düz başlık kalır.
                  name: "highlight",
                  title: "Vurgulu kelime (Medilo)",
                  description:
                    "Başlıkta altın renkle altı çizilerek vurgulanacak kısım. Başlıkta geçmelı; boşsa vurgu yapılmaz.",
                  type: "localeString",
                  hidden: ({ parent }) =>
                    (parent as { variant?: string } | undefined)?.variant !== "medilo",
                },
                {
                  // DSN-90: Medilo kartının sol şeritli bilgi bloğu başlığı —
                  // alt satır siteSettings.phone ile otomatik gelir.
                  name: "calloutTitle",
                  title: "Kart bilgi başlığı (Medilo)",
                  description:
                    "Beyaz kartın sol şeritli bilgi bloğu; altında 'Bizi arayın: <telefon>' satırı otomatik görünür. Boşsa blok render edilmez.",
                  type: "localeString",
                  hidden: ({ parent }) =>
                    (parent as { variant?: string } | undefined)?.variant !== "medilo",
                },
                {
                  name: "image",
                  title: "Arka plan fotoğrafı",
                  description: "Tam ekran ve Medilo versiyonlarının arka planı.",
                  type: "imageWithAlt",
                  hidden: ({ parent }) =>
                    (parent as { variant?: string } | undefined)?.variant === "split",
                  validation: (rule) =>
                    rule.custom((value, context) => {
                      const parent = context?.parent as { variant?: string } | undefined;
                      if (
                        (parent?.variant === "full-bleed" || parent?.variant === "medilo") &&
                        !value
                      ) {
                        return "Bu versiyonda arka plan fotoğrafı zorunludur.";
                      }
                      return true;
                    }),
                },
                {
                  name: "sideImages",
                  title: "Sağ kart görselleri (0-2)",
                  type: "array",
                  hidden: ({ parent }) =>
                    (parent as { variant?: string } | undefined)?.variant !== "split",
                  validation: (rule) => rule.max(2),
                  of: [{ type: "imageWithAlt" }],
                },
              ],
              preview: {
                select: { title: `headline.${studioLocale}`, media: "image", variant: "variant" },
                prepare: (value: Record<string, unknown> = {}) => {
                  const labels: Record<string, string> = {
                    split: "split (sağ kartlı)",
                    "full-bleed": "tam ekran",
                    medilo: "Medilo (beyaz kart)",
                  };
                  const variant = typeof value.variant === "string" ? value.variant : "";
                  return {
                    title:
                      typeof value.title === "string" && value.title
                        ? value.title
                        : "(başlıksız banner)",
                    subtitle: variant ? (labels[variant] ?? variant) : "versiyon seçilmedi",
                    media: value.media as never,
                  };
                },
              },
            },
          ],
        },
        {
          // DSN-89: banner geçiş süresi — karar Aaron'da, CRM'den.
          name: "interval",
          title: "Banner geçiş süresi (saniye)",
          description:
            "Banner'lar kaç saniyede bir değişsin (3-15; önerilen 5). İki ve daha fazla banner varken geçerlidir.",
          type: "number",
          initialValue: 5,
          validation: (rule) => rule.min(3).max(15),
        },
      ],
    }),
    defineField({
      name: "quickServiceLinks",
      title: "Hızlı hizmet bağlantıları",
      type: "array",
      of: [{ type: "reference", to: [{ type: "treatment" }] }],
    }),
    defineField({
      // DSN-61: strateji dokümanı #02 — hero altı kompakt güven bandı.
      name: "trustStrip",
      title: "Güven şeridi",
      // DSN-118: katlanmış başlar.
      options: { collapsible: true, collapsed: true },
      description:
        "Hero altındaki kompakt güven bandı — Google puanı ve doğrulanabilir göstergeler (vaka sayısı, video sayısı). Tamamen boşken bölüm render edilmez.",
      type: "object",
      fields: [
        { name: "rating", title: "Puan (örn. 5,0)", type: "localeString" },
        {
          name: "ratingLabel",
          title: "Puan etiketi (örn. Google Değerlendirmeleri)",
          type: "localeString",
        },
        {
          name: "items",
          title: "Güven göstergeleri",
          type: "array",
          validation: (rule) => rule.max(3),
          of: [
            {
              type: "object",
              name: "trustItem",
              fields: [
                {
                  name: "value",
                  title: "Değer (örn. 300+)",
                  type: "string",
                  validation: (rule) => rule.required(),
                },
                {
                  name: "label",
                  title: "Etiket (örn. Gerçek Vaka)",
                  type: "localeString",
                  validation: (rule) => rule.required(),
                },
              ],
              preview: { select: { title: "value", subtitle: "label.tr" } },
            },
          ],
        },
      ],
    }),
    defineField({
      // DSN-62: strateji dokümanı #03 — ihtiyaç bazlı self-segmentation kartları.
      name: "treatmentPaths",
      title: "Tedavi yolları",
      description:
        "İhtiyaca göre kendini konumlandıran kartlar (örn. eksik dişi yerine koy / tam çene restorasyonu). Kartın tamamı ilgili tedaviye giden link; teknik terim ikinci satırdadır. Boşken bölüm render edilmez.",
      type: "array",
      validation: (rule) => rule.max(4),
      of: [
        {
          type: "object",
          name: "treatmentPath",
          fields: [
            {
              name: "headline",
              title: "Kart başlığı (ihtiyaç cümlesi)",
              type: "localeString",
              validation: (rule) => rule.required(),
            },
            {
              name: "subline",
              title: "Alt satır (teknik terim)",
              type: "localeText",
            },
            { name: "image", title: "Görsel (gerçek vaka/klinik)", type: "imageWithAlt" },
            {
              name: "treatment",
              title: "İlgili tedavi (kartın gittiği sayfa)",
              type: "reference",
              to: [{ type: "treatment" }],
            },
          ],
          preview: { select: { title: "headline.tr", subtitle: "subline.tr" } },
        },
      ],
    }),
    defineField({
      name: "about",
      title: "Hakkında bölümü",
      // DSN-118: katlanmış başlar.
      options: { collapsible: true, collapsed: true },
      type: "object",
      fields: [
        { name: "title", type: "localeString" },
        { name: "body", type: "localeText" },
        {
          name: "benefits",
          title: "Fayda maddeleri (numaralı liste)",
          type: "array",
          of: [{ type: "localeString" }],
          validation: (rule) => rule.max(6),
        },
        { name: "image", type: "imageWithAlt" },
      ],
    }),
    defineField({
      name: "stats",
      title: "İstatistik rozetleri (Hakkında fotoğrafı)",
      description: "Fotoğrafın alt kenarındaki rozetler — en fazla 2 istatistik gösterilir.",
      type: "array",
      validation: (rule) => rule.max(2),
      of: [
        {
          type: "object",
          name: "statPair",
          fields: [
            {
              name: "value",
              title: "Değer (örn. 13+)",
              type: "string",
              validation: (rule) => rule.required(),
            },
            {
              name: "label",
              title: "Etiket (örn. Yıllık Deneyim)",
              type: "localeString",
              validation: (rule) => rule.required(),
            },
          ],
          preview: { select: { title: "value", subtitle: "label.tr" } },
        },
      ],
    }),
    defineField({
      name: "gallery",
      title: "Fotoğraf galerisi",
      description:
        "Galeri sayfasının tamamı — en fazla 24 foto. Ana sayfada yalnız seçki varsa seçki, yoksa ilk 5'i görünür.",
      type: "array",
      of: [{ type: "imageWithAlt" }],
      validation: (rule) => rule.max(24),
    }),
    defineField({
      name: "homeGallery",
      title: "Ana sayfa galeri seçkisi",
      description:
        "Ana sayfadaki galeri bölümünde görünecek en fazla 5 fotoğraf (ilki büyük kare olur). Boşsa 'Fotoğraf galerisi'nin ilk 5'i kullanılır.",
      type: "array",
      of: [{ type: "imageWithAlt" }],
      validation: (rule) => rule.max(5),
    }),
    defineField({
      name: "onceSonraGallery",
      title: "Önce/Sonra galerisi",
      description:
        "Hasta izinli tedavi öncesi/sonrası görselleri — dolunca galeri sayfasında sekme filtresi açılır.",
      type: "array",
      of: [{ type: "imageWithAlt" }],
      validation: (rule) => rule.max(24),
    }),
    defineField({
      name: "onceSonraCases",
      title: "Önce/Sonra vakalar",
      description:
        "Anasayfa önce/sonra karşılaştırma kartları — sürüklenebilir slider'lı. Boşken bölüm render edilmez. Örnek fotoğraflar geçicidir; hasta izinli çiftlerle değiştirilir.",
      type: "array",
      of: [
        {
          type: "object",
          name: "beforeAfterCase",
          fields: [
            { name: "before", title: "Önce fotoğrafı", type: "imageWithAlt" },
            { name: "after", title: "Sonra fotoğrafı", type: "imageWithAlt" },
            { name: "title", title: "Başlık", type: "localeString" },
            { name: "text", title: "Açıklama", type: "localeText" },
            {
              // DSN-84: doküman #04 — vaka künyesi (tedavi · hekim · şube ·
              // tarih). Tek satır; boşken kartta basılmaz.
              name: "meta",
              title: "Vaka künyesi (tek satır)",
              type: "localeString",
            },
            {
              name: "treatment",
              title: "İlgili hizmet",
              type: "reference",
              to: [{ type: "treatment" }],
            },
            {
              // DSN-56: öge bazlı gizle/göster — vaka siteden düşer, CRM'de kalır.
              name: "hidden",
              title: "Gizle",
              type: "boolean",
              initialValue: false,
            },
          ],
        },
      ],
      validation: (rule) => rule.max(12),
    }),
    defineField({
      // DSN-63: strateji dokümanı #06 — ilk değerlendirme formu bölümünün
      // "sonra ne olacak" adımları. Formun kendisi ortak CallbackForm'dur.
      name: "reviewForm",
      title: "Ön değerlendirme formu",
      // DSN-118: katlanmış başlar.
      options: { collapsible: true, collapsed: true },
      description:
        "Ana sayfadaki ön değerlendirme formu bölümü — solda 'sonra ne olacak' adımları, sağda form. Alan boşken bölüm render edilmez (form da girmez).",
      type: "object",
      fields: [
        {
          name: "steps",
          title: "Adımlar (numaralı liste)",
          type: "array",
          validation: (rule) => rule.max(3),
          of: [{ type: "localeText" }],
        },
        {
          // DSN-79: doküman #06 body copy — koordinatör güvencesi. Boşken
          // render edilmez (sıfır-hardcoded-copy kuralı).
          name: "note",
          title: "Destek notu (adımların altında)",
          type: "localeText",
        },
      ],
    }),
    defineField({
      name: "teamSection",
      title: "Ekip bölümü",
      // DSN-118: katlanmış başlar.
      options: { collapsible: true, collapsed: true },
      type: "object",
      fields: [
        { name: "eyebrow", type: "localeString" },
        { name: "heading", type: "localeString" },
        { name: "text", type: "localeText" },
        {
          // DSN-84: doküman #14 — vitrine çıkacak 3-4 hekim seçkisi.
          // Boşsa hekim listesinin ilk 4'ü basılır.
          name: "doctors",
          title: "Vitrin hekimleri (en fazla 4)",
          type: "array",
          validation: (rule) => rule.max(4),
          of: [{ type: "reference", to: [{ type: "doctor" }] }],
        },
        {
          // DSN-84: doküman #14 CTA — "Ekibimizle Tanışın" (hekimler sayfası).
          name: "ctaLabel",
          title: "CTA etiketi",
          type: "localeString",
        },
      ],
    }),
    defineField({
      // DSN-66: strateji dokümanı #10 — seyahat planlama check-listi.
      name: "travelStay",
      title: "Seyahat ve konaklama",
      // DSN-118: katlanmış başlar.
      options: { collapsible: true, collapsed: true },
      description:
        "Uluslararası hastanın lojistik sorularına yanıt: yazılı plan, ziyaret sayısı, ulaşım, konaklama. 'Ücretsiz/hediye' dili kullanılmaz; dahil-hariç bilgisi yazılı olarak. Boşken bölüm render edilmez.",
      type: "object",
      fields: [
        {
          name: "checklist",
          title: "Planlama maddeleri",
          type: "array",
          validation: (rule) => rule.max(8),
          of: [{ type: "localeText" }],
        },
        // DSN-84: doküman #10 — görsel (harita/klinik/İstanbul); data-gated.
        { name: "image", title: "Görsel", type: "imageWithAlt" },
      ],
    }),
    defineField({
      // DSN-66: strateji dokümanı #11 — aftercare belirtileri ve iletişim.
      name: "aftercare",
      title: "Tedavi sonrası bakım",
      // DSN-118: katlanmış başlar.
      options: { collapsible: true, collapsed: true },
      description:
        "Normal iyileşme belirtileri ile bize ulaştırılması gereken durumlar ayrı kartlarda. '24/7' ve garanti dili yalnız operasyonel doğrulamayla kullanılabilir. Boşken bölüm render edilmez.",
      type: "object",
      fields: [
        {
          name: "normal",
          title: "Normal iyileşme belirtileri",
          type: "array",
          validation: (rule) => rule.max(5),
          of: [{ type: "localeText" }],
        },
        {
          name: "urgent",
          title: "Bize ulaştırılması gereken durumlar",
          type: "array",
          validation: (rule) => rule.max(5),
          of: [{ type: "localeText" }],
        },
        {
          name: "contactNote",
          title: "İletişim rotası notu",
          type: "localeText",
        },
      ],
    }),
    defineField({
      // DSN-65: strateji dokümanı #08/#09 — yüksek niyetli tedavi karar
      // modülleri (implant / gülüş tasarımı). Öge bazlı hidden (DSN-56).
      name: "decisionModules",
      title: "Karar modülleri",
      description:
        "En yüksek niyetli tedavi gruplarına derin geçiş modülleri (implant, gülüş tasarımı). Her modül: başlık + metin + en fazla 3 seçenek kartı (tedavi linkli) + medya (video/görsel) + CTA tedavisi. Boşken bölüm render edilmez.",
      type: "array",
      validation: (rule) => rule.max(2),
      of: [
        {
          type: "object",
          name: "decisionModule",
          fields: [
            { name: "eyebrow", title: "Üst etiket", type: "localeString" },
            {
              name: "heading",
              title: "Başlık",
              type: "localeString",
              validation: (rule) => rule.required(),
            },
            { name: "body", title: "Açıklama", type: "localeText" },
            { name: "image", title: "Görsel (video yoksa)", type: "imageWithAlt" },
            {
              name: "youtubeId",
              title: "YouTube video kimliği (hekim açıklaması)",
              type: "string",
            },
            {
              name: "options",
              title: "Seçenek kartları",
              type: "array",
              validation: (rule) => rule.max(3),
              of: [
                {
                  type: "object",
                  name: "decisionOption",
                  fields: [
                    {
                      name: "title",
                      title: "Seçenek başlığı",
                      type: "localeString",
                      validation: (rule) => rule.required(),
                    },
                    { name: "text", title: "Kısa açıklama", type: "localeText" },
                    {
                      name: "treatment",
                      title: "İlgili tedavi",
                      type: "reference",
                      to: [{ type: "treatment" }],
                    },
                  ],
                  preview: { select: { title: "title.tr" } },
                },
              ],
            },
            {
              name: "ctaTreatment",
              title: "CTA tedavisi (modülün ana linki)",
              type: "reference",
              to: [{ type: "treatment" }],
            },
            {
              name: "hidden",
              title: "Gizle",
              type: "boolean",
              initialValue: false,
            },
          ],
          preview: { select: { title: "heading.tr" } },
        },
      ],
    }),
    defineField({
      // DSN-64: strateji dokümanı #07 — süreç netliği (6 adımlı timeline).
      name: "howItWorks",
      title: "Nasıl işler",
      // DSN-118: katlanmış başlar.
      options: { collapsible: true, collapsed: true },
      description:
        "Tedavi yolculuğu adımları — xl'de yatay timeline, mobilde dikey. Adımlar bağlam anlatır; süre/garanti iddiası içermez. Boşken bölüm render edilmez.",
      type: "object",
      fields: [
        {
          name: "steps",
          title: "Adımlar",
          type: "array",
          validation: (rule) => rule.max(6),
          of: [
            {
              type: "object",
              name: "journeyStep",
              fields: [
                {
                  name: "title",
                  title: "Adım başlığı",
                  type: "localeString",
                  validation: (rule) => rule.required(),
                },
                { name: "text", title: "Kısa açıklama", type: "localeText" },
              ],
              preview: { select: { title: "title.tr" } },
            },
          ],
        },
      ],
    }),
    defineField({
      name: "cta",
      title: "CTA bandı",
      // DSN-118: katlanmış başlar.
      options: { collapsible: true, collapsed: true },
      type: "object",
      fields: [
        { name: "title", type: "localeString" },
        { name: "text", type: "localeText" },
        {
          // DSN-64: doküman #15 güven satırı — privacy/response/provisional.
          name: "trustLine",
          title: "Güven satırı (gizlilik/yanıt kanalı notu)",
          type: "localeText",
        },
      ],
    }),
    defineField({
      // DSN-116 (issue #451): Aaron "youtube ve instagramdakileri ayiralim;
      // CRM'de listeleyip kısıtlamayla ana sayfaya embed edelim" — DSN-111'in
      // tek karışık mediaEmbeds dizisi İKİ ayrı listeye + liste başına
      // "anasayfa limiti"ne bölündü. Eski mediaEmbeds alanı formdan kalktı
      // (dataset verisi durur; DSN-95 A-grubu deseni). videoTestimonials'ın
      // hâlâ dışarı linklediği 6 gerçek hasta videosu videoEmbeds'e taşınır
      // (packages/migration/seed-com-media-separation.mjs) — böylece tek
      // CRM listesinden yönetilir ve sayfa içinde oynar (issue #439).
      // Öge bazlı Gizle (DSN-56 deseni) ve sürükle-bırak sıra korunur.
      name: "videoEmbeds",
      title: "YouTube videoları",
      description:
        "Ana sayfadaki hasta video ızgarası. Videolar sayfadan çıkmadan, sayfa içinde izlenir. Öğeleri sürükleyerek sıralayın; 'Gizle' işaretli öğe sitede görünmez (burada kalır). 'Anasayfa limiti' kaç videonun doğrudan görüneceğini belirler; kalanı 'Daha Fazlasını Keşfedin' düğmesiyle açılır.",
      type: "array",
      validation: (rule) => rule.max(12),
      of: [
        {
          type: "object",
          name: "videoEmbedItem",
          fields: [
            {
              name: "url",
              title: "YouTube adresi",
              description:
                "watch / youtu.be / shorts bağlantısı ya da doğrudan video kimliği (örn. https://www.youtube.com/watch?v=XXXX). Tanınmayan adres reddedilir.",
              type: "url",
              validation: (rule) =>
                rule.required().custom((value) => {
                  const raw = typeof value === "string" ? value : "";
                  if (parseMediaEmbedUrl("youtube", raw)) return true;
                  return "Geçerli bir YouTube bağlantısı girin (örn. https://www.youtube.com/watch?v=XXXX) ya da doğrudan video kimliği.";
                }),
            },
            { name: "caption", title: "Başlık", type: "localeString" },
            {
              name: "hidden",
              title: "Gizle",
              type: "boolean",
              initialValue: false,
            },
          ],
          preview: {
            select: {
              caption: `caption.${studioLocale}`,
              url: "url",
            },
            prepare: (value: Record<string, unknown> = {}) => {
              const url = typeof value.url === "string" ? value.url : "";
              const recognized = Boolean(parseMediaEmbedUrl("youtube", url));
              const status = !url
                ? "adres girilmedi"
                : recognized
                  ? "adres tanındı"
                  : "adres TANINMADI";
              return {
                title:
                  typeof value.caption === "string" && value.caption
                    ? value.caption
                    : "(başlıksız video)",
                subtitle: `YouTube · ${status}`,
              };
            },
          },
        },
      ],
    }),
    defineField({
      name: "videoEmbedsLimit",
      title: "Anasayfa limiti (YouTube)",
      description:
        "Video ızgarasında doğrudan görünecek YouTube videosu sayısı. Daha fazlası 'Daha Fazlasını Keşfedin' düğmesiyle aynı bölümde açılır.",
      type: "number",
      validation: (rule) => rule.required().min(1).max(12),
      initialValue: 3,
    }),
    defineField({
      name: "instagramEmbeds",
      title: "Instagram gönderileri",
      description:
        "Video ızgarasının altındaki Instagram şeridi. Gönderi/reels sayfadan çıkmadan, sayfa içinde gösterilir. Öğeleri sürükleyerek sıralayın; 'Gizle' işaretli öğe sitede görünmez (burada kalır).",
      type: "array",
      validation: (rule) => rule.max(6),
      of: [
        {
          type: "object",
          name: "instagramEmbedItem",
          fields: [
            {
              name: "url",
              title: "Instagram adresi",
              description:
                "Gönderi veya reels bağlantısı (örn. https://www.instagram.com/p/XXXX/). Tanınmayan adres reddedilir.",
              type: "url",
              validation: (rule) =>
                rule.required().custom((value) => {
                  const raw = typeof value === "string" ? value : "";
                  if (parseMediaEmbedUrl("instagram", raw)) return true;
                  return "Geçerli bir Instagram gönderi/reels bağlantısı girin (örn. https://www.instagram.com/p/XXXX/).";
                }),
            },
            {
              name: "poster",
              // DSN-117 (issue #453): Aaron "insta'da çerçeve içindeki yazıları
              // kaldır, YouTube'daki gibi video üzerinde olsun, video
              // başlayınca gitsin" — kapak doluysa başlık kapak ÜZERİNDE
              // overlay olarak basılır ve tıkla-oynat ile iframe'e geçildiğinde
              // kaybolur (YouTube kartlarıyla aynı davranış). Instagram embed
              // otomatik oynatma desteklemez: iframe açıldığında oynatma
              // Instagram çerçevesinin kendi düğmesiyle başlar. Kapak boşsa
              // mevcut davranış (iframe + alt başlık bandı) fallback kalır.
              title: "Kapak görseli",
              description:
                "Gönderi/reels kapağı (dikey 9:16 önerilir). Doluysa kapak üzerinde başlık görünür ve video başlayınca kaybolur — YouTube kartlarıyla aynı. Boşsa gönderi doğrudan resmî gömmeyle açılır ve başlık çerçevenin altında kalır.",
              type: "imageWithAlt",
            },
            { name: "caption", title: "Başlık / alt yazı", type: "localeString" },
            {
              name: "hidden",
              title: "Gizle",
              type: "boolean",
              initialValue: false,
            },
          ],
          preview: {
            select: {
              caption: `caption.${studioLocale}`,
              url: "url",
            },
            prepare: (value: Record<string, unknown> = {}) => {
              const url = typeof value.url === "string" ? value.url : "";
              const recognized = Boolean(parseMediaEmbedUrl("instagram", url));
              const status = !url
                ? "adres girilmedi"
                : recognized
                  ? "adres tanındı"
                  : "adres TANINMADI";
              return {
                title:
                  typeof value.caption === "string" && value.caption
                    ? value.caption
                    : "(başlıksız gönderi)",
                subtitle: `Instagram · ${status}`,
              };
            },
          },
        },
      ],
    }),
    defineField({
      name: "instagramEmbedsLimit",
      title: "Anasayfa limiti (Instagram)",
      description: "Instagram şeridinde gösterilecek gönderi sayısı. 0 = şerit hiç gösterilmez.",
      type: "number",
      validation: (rule) => rule.required().min(0).max(6),
      initialValue: 1,
    }),
    defineField({
      // DSN-56: içerik bazlı gizle/göster — bölüm verisi CRM'de kalır, yalnız
      // anasayfa render'ından düşer (compose.tsx HomeSections filtresi).
      name: "hiddenSections",
      title: "Gizlenen bölümler",
      description:
        "Seçilen bölümler anasayfada gösterilmez (içerikleri silinmez). Tümünü geri açmak için listeyi boşaltın.",
      type: "array",
      of: [{ type: "string" }],
      // DSN-105: seçenek listesi HOME_SECTION_IDS'ten türetilir (web
      // composition ile aynı tek kaynak) — elle senkron liste kalmadı.
      options: {
        list: HOME_SECTION_OPTIONS,
      },
    }),
    // DSN-113: anasayfa meta'ları CRM'den — boşken web fallback (hero başlığı
    // → page-strings) aynı davranışta çalışır.
    defineField({ name: "seo", title: "SEO", type: "seo" }),
    defineField({
      // DSN-120 (issue #460): Aaron "bu componentleri de bu şekilde
      // listeleyebilelim, bu listeleride sürükle bırak ile değiştirebilelim"
      // — string üyeli checkbox listesi, obje üyeli sürüklenebilir listeye
      // döndü (Sanity'de object üyeli diziler natif sürüklenebilir; her kart
      // preview'ıyla bölüm adını stüdyo dilinde gösterir). initialValue yeni
      // dokümana tüm bölümleri kod sırasıyla koyar; mevcut dokümanlar
      // seed-home-section-order.mjs ile aynı sırayla doldurulur (tek
      // seferlik). Sözleşme değişmedi (DSN-114): boş/null = kod sırası;
      // bilinmeyen id düşer; eksikler sona eklenir (orderedHomeSections).
      // Web tarafı iki şekli de normalizeHomeSectionOrder ile okur.
      // Bölümü SAYFADAN ÇIKARMAK bu alanın değil hiddenSections'ın işi.
      name: "sectionsOrder",
      title: "Bölüm sırası",
      description:
        "Bölümleri sürükleyerek sayfadaki sıralarını değiştirin. Listede olmayan bir bölüm varsa varsayılan sıranın sonuna eklenir; 'Gizlenen bölümler'de seçililer yine gösterilmez. Değişiklik, yayına alma (deploy) sonrası sitede görünür.",
      type: "array",
      initialValue: () => HOME_SECTION_IDS.map((id) => ({ _type: "homeSectionOrderItem", id })),
      of: [
        {
          type: "object",
          name: "homeSectionOrderItem",
          title: "Bölüm",
          fields: [
            {
              name: "id",
              title: "Bölüm",
              type: "string",
              options: { list: HOME_SECTION_OPTIONS },
              validation: (rule) => rule.required(),
            },
          ],
          preview: {
            select: { id: "id" },
            prepare: (value: Record<string, unknown> = {}) => {
              const id = typeof value.id === "string" ? value.id : "";
              const known = id in HOME_SECTION_TITLES;
              return {
                title: known ? HOME_SECTION_TITLES[id as HomeSectionId] : id || "(bölüm seçilmedi)",
                subtitle: id || "bölüm seçilmedi",
              };
            },
          },
        },
      ],
      validation: (rule) => [
        rule.unique().error("Aynı bölüm listede yalnız bir kez olabilir."),
        rule
          .custom((value) => {
            const list = Array.isArray(value) ? value : [];
            const count = list.length;
            if (count === 0 || count >= HOME_SECTION_IDS.length) return true;
            return `Listede ${count}/${HOME_SECTION_IDS.length} bölüm var; eksikler varsayılan sıranın sonunda gösterilir. Bir bölümü kaldırmak yerine 'Gizlenen bölümler' seçeneğini kullanın.`;
          })
          .warning(),
      ],
    }),
  ],
  preview: { select: { title: "hero.headline.tr" } },
});
