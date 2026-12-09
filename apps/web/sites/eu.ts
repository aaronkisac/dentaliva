import type { SiteConfig } from "../src/config-types";

/** dentaliva.eu — English sister site for international patients. */
export const site = {
  id: "eu",
  domain: "www.dentaliva.eu",
  // DSN-97: header dil toggle'ının bugünkü served adresi — custom-domain DNS
  // aktifleşince `https://www.dentaliva.eu`'ya döner; canonical/robots/sitemap
  // `domain` alanını kullanmaya devam eder.
  servedUrl: "https://dentaliva-eu.dentaliva.workers.dev",
  locales: ["en"],
  defaultLocale: "en",
  sanity: { projectId: "84n9qnfg", dataset: "production", stagingDataset: "staging" },
  sisterDomains: ["dentaliva.com", "dentaliva.nl"],
  routes: {
    about: "/about",
    treatments: "/services",
    doctors: "/doctors",
    branches: "/branches",
    blog: "/blog",
    events: "/events",
    contact: "/contact",
    gallery: "/gallery",
    legal: "/privacy",
  },
  nav: [
    { label: "About Us", href: "/about" },
    { label: "Our Treatments", href: "/services" },
    { label: "Our Doctors", href: "/doctors" },
    { label: "Branches", href: "/branches" },
    { label: "Blog", href: "/blog" },
    { label: "Contact", href: "/contact" },
  ],
  features: {
    // The chatbot JSON contract is a dentaliva.com v1 feature (ADR decision);
    // the EU site starts without it.
    chatbotApi: false,
    blog: true,
    // #429: events page ships com-first; segment pruned until content lands.
    events: false,
  },
  sections: {
    // DSN-98: com'un DSN-84 funnel sırası eu/nl'e de uygulanır (Aaron:
    // "tüm değişiklikleri diğer domainlere de uygula") — ticker/about/
    // quickServices/gallery çıkar, cta↔faq yer değişir. videoTestimonials/
    // reviews CMS hiddenSections ile gizli; dizide kalırlar.
    home: [
      "hero",
      "trustStrip",
      "treatmentPaths",
      "onceSonra",
      "videoTestimonials",
      "reviewForm",
      "howItWorks",
      "decisionModules",
      "travelStay",
      "aftercare",
      "reviews",
      // DSN-111: YouTube/Instagram gömüleri — veri-gated (mediaEmbeds boşsa render edilmez).
      "mediaEmbeds",
      "clinics",
      "doctors",
      "cta",
      "faq",
    ],
  },
} as const satisfies SiteConfig;
