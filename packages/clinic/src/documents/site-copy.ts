import { defineField, defineType } from "sanity";

/**
 * Singleton: tüm arayüz metinleri — sıfır-hardcoded-copy kuralının (AGENTS.md)
 * tam zorlaması. Kod içinde kalan her başlık/etiket buraya taşınır; müşteri
 * Studio'dan düzenler, webhook yeniden derlemesinde yayına girer.
 *
 * Düzen (2026-12-09): belge sekme grupları + sectionHeadings içinde
 * Anasayfa/İç Sayfalar alt sekmeleri. Alan adları ve veri şekli DEĞİŞMEDİ —
 * yalnız Studio sunumu (groups/group başlıkları).
 *
 * Sanity 6.16 sınırlaması: üyesi YALNIZ array tipinde alan olan grubun
 * sekmesi çizilmez (array alan grup içinde render olur ama sekmeyi
 * kendisi tetikleyemez) — bu yüzden navMenu (array) "arayuz" grubunda,
 * ui (object) ile birlikte. Yeni grup eklerken en az bir object alanı
 * üye yap.
 */
export const siteCopy = defineType({
  name: "siteCopy",
  title: "Site Metinleri",
  type: "document",
  groups: [
    { name: "anasayfa", title: "Anasayfa", default: true },
    { name: "basliklar", title: "Bölüm Başlıkları" },
    { name: "footer", title: "Footer" },
    { name: "arayuz", title: "Arayüz" },
  ],
  fields: [
    defineField({
      name: "heroTrust",
      title: "Hero güven satırı",
      group: "anasayfa",
      type: "object",
      fields: [
        { name: "since", title: "Kuruluş", type: "localeText" },
        { name: "experience", title: "Deneyim", type: "localeText" },
        { name: "googleRating", title: "Google değerlendirmesi", type: "localeText" },
      ],
    }),
    defineField({
      name: "faq",
      title: "SSS bölümü",
      group: "anasayfa",
      type: "object",
      fields: [
        { name: "eyebrow", title: "Üst etiket", type: "localeText" },
        { name: "support", title: "Destek metni", type: "localeText" },
        { name: "ctaLabel", title: "CTA buton metni", type: "localeText" },
        {
          name: "ctaHref",
          title: "CTA hedefi (dahili yol veya tam URL)",
          type: "string",
          description: "Örn. /iletisim",
        },
      ],
    }),
    defineField({
      name: "sectionHeadings",
      title: "Sayfa içi bölüm başlıkları",
      group: "basliklar",
      type: "object",
      groups: [
        { name: "anasayfa", title: "Anasayfa", default: true },
        { name: "sayfalar", title: "İç Sayfalar" },
      ],
      fields: [
        // — Anasayfa (bölüm akış sırasıyla) —
        {
          name: "treatmentPathsEyebrow",
          title: "Tedavi yolları üst etiketi",
          type: "localeText",
          group: "anasayfa",
        },
        {
          name: "treatmentPathsHeading",
          title: "Tedavi yolları başlığı",
          type: "localeText",
          group: "anasayfa",
        },
        {
          name: "onceSonraEyebrow",
          title: "Önce/Sonra üst etiketi",
          type: "localeText",
          group: "anasayfa",
        },
        {
          name: "onceSonraHeading",
          title: "Önce/Sonra başlığı",
          type: "localeText",
          group: "anasayfa",
        },
        {
          name: "resultsVaryNote",
          title: "Önce/sonra sonuç notu",
          type: "localeText",
          group: "anasayfa",
        },
        {
          name: "videoReviews",
          title: "Hasta videoları başlığı",
          type: "localeText",
          group: "anasayfa",
        },
        {
          name: "reviewFormEyebrow",
          title: "Ön değerlendirme formu üst etiketi",
          type: "localeText",
          group: "anasayfa",
        },
        {
          name: "reviewFormHeading",
          title: "Ön değerlendirme formu başlığı",
          type: "localeText",
          group: "anasayfa",
        },
        {
          name: "howItWorksEyebrow",
          title: "Nasıl işler üst etiketi",
          type: "localeText",
          group: "anasayfa",
        },
        {
          name: "howItWorksHeading",
          title: "Nasıl işler başlığı",
          type: "localeText",
          group: "anasayfa",
        },
        {
          name: "travelEyebrow",
          title: "Seyahat üst etiketi",
          type: "localeText",
          group: "anasayfa",
        },
        { name: "travelHeading", title: "Seyahat başlığı", type: "localeText", group: "anasayfa" },
        {
          name: "aftercareEyebrow",
          title: "Aftercare üst etiketi",
          type: "localeText",
          group: "anasayfa",
        },
        {
          name: "aftercareHeading",
          title: "Aftercare başlığı",
          type: "localeText",
          group: "anasayfa",
        },
        {
          name: "aftercareNormalTitle",
          title: "Aftercare normal kart başlığı",
          type: "localeText",
          group: "anasayfa",
        },
        {
          name: "aftercareUrgentTitle",
          title: "Aftercare iletişim kart başlığı",
          type: "localeText",
          group: "anasayfa",
        },
        {
          name: "reviews",
          title: "Hasta yorumları başlığı",
          type: "localeText",
          group: "anasayfa",
        },
        {
          name: "mediaEmbedsEyebrow",
          title: "Medya gömüleri üst etiketi",
          type: "localeText",
          group: "anasayfa",
        },
        {
          name: "mediaEmbedsHeading",
          title: "Medya gömüleri başlığı",
          type: "localeText",
          group: "anasayfa",
        },
        {
          name: "clinicsEyebrow",
          title: "Üç klinik üst etiketi",
          type: "localeText",
          group: "anasayfa",
        },
        {
          name: "clinicsHeading",
          title: "Üç klinik başlığı",
          type: "localeText",
          group: "anasayfa",
        },
        {
          name: "clinicsIntro",
          title: "Üç klinik giriş metni",
          type: "localeText",
          group: "anasayfa",
        },
        {
          name: "finalCtaEyebrow",
          title: "Final CTA üst etiketi",
          type: "localeText",
          group: "anasayfa",
        },
        {
          name: "faq",
          title: "Sıkça sorulan sorular başlığı",
          type: "localeText",
          group: "anasayfa",
        },
        {
          name: "galleryHome",
          title: "Galeri bölümü başlığı",
          type: "localeText",
          group: "anasayfa",
        },
        {
          name: "allGalleryCta",
          title: "Tüm fotoğraflar bağlantısı",
          type: "localeText",
          group: "anasayfa",
        },
        {
          name: "servicesEyebrow",
          title: "Hizmetlerimiz üst etiketi",
          type: "localeText",
          group: "anasayfa",
        },
        {
          name: "servicesHeading",
          title: "Hizmetlerimiz başlığı",
          type: "localeText",
          group: "anasayfa",
        },
        {
          name: "allServicesCta",
          title: "Tüm hizmetler butonu",
          type: "localeText",
          group: "anasayfa",
        },

        // — İç Sayfalar (sayfa sayfa) —
        {
          name: "doctorsLead",
          title: "Hekimlerimiz — sayfa açıklaması",
          type: "localeText",
          group: "sayfalar",
        },
        {
          name: "relatedDoctors",
          title: "Tedavi detayı — İlgili hekimler",
          type: "localeText",
          group: "sayfalar",
        },
        {
          name: "keyBenefits",
          title: "Tedavi detayı — Öne çıkan faydalar",
          type: "localeText",
          group: "sayfalar",
        },
        {
          name: "treatmentProcessEyebrow",
          title: "Tedavi detayı — Tedavi süreci üst etiketi",
          type: "localeText",
          group: "sayfalar",
        },
        {
          name: "treatmentProcess",
          title: "Tedavi detayı — Tedavi süreci başlığı",
          type: "localeText",
          group: "sayfalar",
        },
        {
          name: "branchContact",
          title: "Şube detayı — İletişim başlığı",
          type: "localeText",
          group: "sayfalar",
        },
        {
          name: "routeLink",
          title: "Yol tarifi bağlantısı",
          type: "localeText",
          group: "sayfalar",
        },
        {
          name: "branchesLead",
          title: "Şubelerimiz — sayfa açıklaması",
          type: "localeText",
          group: "sayfalar",
        },
        {
          name: "callbackForm",
          title: "Geri arama formu başlığı",
          type: "localeText",
          group: "sayfalar",
        },
        {
          name: "galleryPage",
          title: "Galeri sayfası başlığı",
          type: "localeText",
          group: "sayfalar",
        },
        {
          name: "galleryEyebrow",
          title: "Galeri — üst etiket",
          type: "localeText",
          group: "sayfalar",
        },
        { name: "galleryLead", title: "Galeri — açıklama", type: "localeText", group: "sayfalar" },
        {
          name: "galleryEmpty",
          title: "Galeri — boş durumu",
          type: "localeText",
          group: "sayfalar",
        },
        {
          name: "blogFeatured",
          title: "Blog vitrin üst etiketi (/blog)",
          type: "localeText",
          group: "sayfalar",
        },
        {
          name: "eventsUpcoming",
          title: "Yaklaşan etkinlikler başlığı (/etkinliklerimiz)",
          type: "localeText",
          group: "sayfalar",
        },
        {
          name: "eventsPast",
          title: "Geçmiş etkinlikler başlığı (/etkinliklerimiz)",
          type: "localeText",
          group: "sayfalar",
        },
        {
          name: "eventsQuickNav",
          title: "Etkinlikler — hızlı geçiş etiketi (sol menü)",
          type: "localeText",
          group: "sayfalar",
        },
      ],
    }),
    defineField({
      name: "navMenu",
      title: "Tedaviler menüsü (header açılır menü)",
      group: "arayuz",
      description:
        "Header'daki Tedaviler menüsünün grupları — sırayla sütunlara düşer. Başlıksız grup, başlıklı sütunların altına hizalanır. Menü boşsa Tedaviler bağlantısı düz kalır (açılmaz).",
      type: "array",
      of: [
        {
          type: "object",
          name: "navMenuGroup",
          fields: [
            {
              name: "heading",
              title: "Grup başlığı",
              type: "localeString",
              description: "Boş bırakılabilir — başlıksız sütun olarak çizilir.",
            },
            {
              name: "headingPage",
              title: "Başlık sayfası (başlığı linke çevirir)",
              type: "reference",
              to: [{ type: "treatment" }],
            },
            {
              name: "treatments",
              title: "Tedaviler",
              type: "array",
              of: [{ type: "reference", to: [{ type: "treatment" }] }],
            },
          ],
          validation: (rule) =>
            rule.custom((group: { heading?: unknown; treatments?: unknown[] } | undefined) =>
              !group || (!group.heading && !(group.treatments ?? []).length)
                ? "Grup en az bir başlık ya da tedavi içermeli."
                : true,
            ),
        },
      ],
    }),
    defineField({
      name: "footer",
      title: "Footer başlıkları",
      group: "footer",
      type: "object",
      fields: [
        { name: "contactHeading", title: "İletişim sütunu", type: "localeText" },
        { name: "quickLinksHeading", title: "Hızlı erişim sütunu", type: "localeText" },
        { name: "followHeading", title: "Takip sütunu", type: "localeText" },
      ],
    }),
    defineField({
      name: "ui",
      title: "Arayüz metinleri",
      group: "arayuz",
      type: "object",
      fields: [
        { name: "lightboxClose", title: "Lightbox kapat", type: "localeText" },
        { name: "notFoundTitle", title: "404 başlık", type: "localeText" },
        { name: "notFoundBody", title: "404 açıklama", type: "localeText" },
        { name: "notFoundBackLink", title: "404 ana sayfa bağlantısı", type: "localeText" },
        { name: "onceSonraBefore", title: "Önce/Sonra 'Önce' rozeti", type: "localeText" },
        { name: "onceSonraAfter", title: "Önce/Sonra 'Sonra' rozeti", type: "localeText" },
        {
          name: "menuAllLink",
          title: "Menü 'tümünü gör' bağlantısı",
          type: "localeText",
          description: "Tedaviler açılır menüsünün altındaki liste sayfası bağlantısı.",
        },
        {
          name: "appointmentCta",
          title: "Randevu butonu (dönüşüm bandı)",
          type: "localeText",
          description: "İç sayfa sonlarındaki bandın randevu butonu metni.",
        },
        {
          name: "treatmentMidCta",
          title: "Tedavi gövdesi orta molası",
          type: "localeText",
          description: "Uzun tedavi metinlerinin ortasındaki randevu kartının metni (ReadingCta).",
        },
        {
          name: "branchDetailLink",
          title: "Şube detay bağlantısı",
          type: "localeText",
          description: "Şube listeleme satırlarındaki detay bağlantısı metni.",
        },
        {
          name: "blogReadCta",
          title: "Blog okuma bağlantısı",
          type: "localeText",
          description: "Blog vitrin ve kartlarındaki okuma bağlantısı metni.",
        },
        {
          name: "eventDetailLink",
          title: "Etkinlik detay bağlantısı",
          type: "localeText",
          description: "Etkinlik kartlarındaki detay bağlantısı metni.",
        },
      ],
    }),
  ],
  preview: { prepare: () => ({ title: "Site Metinleri" }) },
});
