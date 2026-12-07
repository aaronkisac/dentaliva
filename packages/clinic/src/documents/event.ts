import { defineField, defineType } from "sanity";
import { studioLocale } from "@dentaliva/sanity-schema";

import { publishableSlugValidation } from "../slug";

/**
 * Etkinlik (#429): şehir buluşmaları / kongre katılımları — antlara dental
 * events referansının Dentaliva uyarlaması. Bölünme CRM'de elle yapılır
 * (`status`): statik export'ta tarih-magic'i sürpriz kaynağı olmasın; Aaron
 * etkinliği "Geçmiş"e aldığında arşiv bölümüne düşer. Galeriler geçmiş
 * etkinliklerin "oradaydık" arşivini taşır (antlara'nın "We were here" bandı).
 */
export const event = defineType({
  name: "event",
  title: "Etkinlik",
  type: "document",
  groups: [
    { name: "basics", title: "Temel", default: true },
    { name: "content", title: "İçerik" },
    { name: "seo", title: "SEO" },
  ],
  fields: [
    defineField({
      name: "title",
      title: "Başlık",
      type: "localeString",
      description: "Etkinlik adı — örn. 'Londra Gülüş Buluşması 2026'.",
      validation: (rule) => rule.required(),
      group: "basics",
    }),
    defineField({
      name: "slug",
      title: "URL",
      type: "slug",
      options: { source: `title.${studioLocale}` },
      validation: publishableSlugValidation,
      group: "basics",
    }),
    defineField({
      name: "status",
      title: "Durum",
      type: "string",
      description: "Yaklaşan etkinlikler listede öne çıkar; geçmişler arşive düşer.",
      options: {
        list: [
          { title: "Yaklaşan Etkinlik", value: "upcoming" },
          { title: "Geçmiş Etkinlik", value: "past" },
        ],
        layout: "radio",
      },
      initialValue: "upcoming",
      validation: (rule) => rule.required(),
      group: "basics",
    }),
    defineField({
      name: "startDate",
      title: "Etkinlik tarihi",
      type: "datetime",
      description: "Sayfada site dilinde görüntülenir ('12 Mart 2026').",
      validation: (rule) => rule.required(),
      group: "basics",
    }),
    defineField({
      name: "location",
      title: "Konum",
      type: "localeString",
      description: "Şehir + ülke — örn. 'Londra, Birleşik Krallık'.",
      group: "basics",
    }),
    defineField({
      name: "region",
      title: "Bölge (hızlı geçiş grubu)",
      type: "localeString",
      description:
        "Liste sayfasının sol hızlı geçiş menüsünde grubu belirler — şehir/bölge adı, örn. 'İstanbul'. Aynı bölgedeki etkinlikler tek bölümde toplanır; hiçbir etkinlikte doldurulmadıysa listelenme tek 'Yaklaşan Etkinlikler' bölümünde kalır.",
      group: "basics",
    }),
    defineField({
      name: "excerpt",
      title: "Özet",
      type: "localeText",
      description: "Kartlarda ve detay girişinde görünen 1-2 cümlelik tanıtım.",
      group: "content",
    }),
    defineField({
      name: "coverImage",
      title: "Kapak görseli",
      type: "imageWithAlt",
      description: "Liste kartı ve detay hero'su. Yatay kare (4:3 / 3:2) önerilir.",
      group: "content",
    }),
    defineField({
      name: "body",
      title: "İçerik",
      type: "localeBlockContent",
      description: "Detay sayfası metni — başlıklı bölümler marka bantlarına dönüşür.",
      group: "content",
    }),
    defineField({
      name: "gallery",
      title: "Etkinlik fotoğrafları",
      type: "array",
      of: [{ type: "imageWithAlt" }],
      description:
        "Detay sayfasındaki galeri — geçmiş etkinliklerin 'oradaydık' arşivi. Lightbox ile açılır.",
      group: "content",
    }),
    defineField({ name: "seo", title: "SEO", type: "seo", group: "seo" }),
  ],
  preview: {
    select: {
      title: `title.${studioLocale}`,
      status: "status",
      startDate: "startDate",
      media: "coverImage",
    },
    prepare: ({ title, status, startDate, media }: Record<string, unknown> = {}) => {
      const statusLabel = status === "past" ? "Geçmiş" : "Yaklaşan";
      const date = typeof startDate === "string" ? ` · ${startDate.slice(0, 10)}` : "";
      return {
        title: typeof title === "string" && title ? title : "(başlıksız etkinlik)",
        subtitle: `${statusLabel}${date}`,
        media: media as never,
      };
    },
  },
});
