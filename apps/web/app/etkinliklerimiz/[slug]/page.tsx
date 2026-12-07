import type { Metadata } from "next";

import Image from "next/image";

import { t, tBlocks } from "../../../src/i18n";
import { buildBreadcrumbJsonLd, buildEventJsonLd } from "@dentaliva/seo";

import { Reveal, Heading, Section, Text } from "@dentaliva/ui";
import { JsonLd } from "../../../components/json-ld";
import { CtaBand } from "../../../components/cta-band";
import { PortableTextSections } from "../../../components/portable-text-sections";
import { BranchGallery } from "../../../components/branch-gallery";
import { formatEventDate } from "../../../components/event-card";
import { SeedPlaceholder } from "../../../components/seed-placeholder";
import { fetchEventBySlug, fetchEvents } from "../../../src/content/events";
import { fetchHomePageDocument, fetchSiteSettings } from "../../../src/content/home";
import { fetchSiteCopy } from "../../../src/content/site-copy";
import { readClient } from "../../../src/sanity";
import { absoluteUrl, pageMetadata, sanityImageUrl } from "../../../src/seo";
import { pageString } from "../../../src/page-strings";
import { routes } from "../../../src/routes";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams(): Promise<Array<{ slug: string }>> {
  const events = await fetchEvents(readClient);
  const params = events
    .filter((event): event is typeof event & { slug: string } => Boolean(event.slug))
    .map((event) => ({ slug: event.slug }));
  // output: "export" rejects an empty params array — a fresh clone with an
  // empty Sanity project must still build (STR-1 template dry run).
  return params.length > 0 ? params : [{ slug: "_seed" }];
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const event = await fetchEventBySlug(readClient, slug);
  // PRF-5: _seed placeholder sayfaları dizine eklenmesin.
  if (!event) return { title: pageString("eventsTitle"), robots: { index: false, follow: false } };
  return pageMetadata({
    path: routes.event(slug),
    title: t(event.title) || pageString("eventsTitle"),
    description: t(event.excerpt),
    seo: event.seo,
    ogImageRef: event.coverImage?.ref,
    ogImageAlt: t(event.coverImage?.alt) || t(event.title),
  });
}

/**
 * #429: etkinlik detayı — blog detay kalıbının etkinlik uyarlaması:
 * gold-dash listeye dönüş bağlantısı, tarih·konum künye satırı, kapak
 * görseli, gövde marka bantları (PortableTextSections) ve etkinlik
 * galerisi (BranchGallery mosaic + lightbox — bileşen jenerik foto
 * grid'i; şube sayfasıyla aynı client yüzeyi, yeni JS yok). Event
 * JSON-LD + breadcrumb.
 */
export default async function EventDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const event = await fetchEventBySlug(readClient, slug);
  if (!event) {
    return <SeedPlaceholder title={pageString("eventsTitle")} />;
  }

  const blocks = tBlocks(event.body);
  const dateLabel = event.startDate ? formatEventDate(event.startDate) : "";
  const location = t(event.location);
  const galleryHeading = pageString("eventsGalleryHeading");

  // DSN-24: sayfa sonu bandının CMS içeriği; fetch hatasında sessizce düşer.
  const [homePage, settings, copy] = await Promise.all([
    fetchHomePageDocument(readClient).catch(() => null),
    fetchSiteSettings(readClient),
    fetchSiteCopy(readClient),
  ]);
  const lightboxClose = t(copy?.ui?.lightboxClose) || undefined;

  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: pageString("breadcrumbHome"), url: absoluteUrl("/") },
          { name: pageString("eventsTitle"), url: absoluteUrl(routes.events) },
          {
            name: t(event.title) || pageString("eventsTitle"),
            url: absoluteUrl(routes.event(slug)),
          },
        ])}
      />
      <JsonLd
        data={buildEventJsonLd({
          name: t(event.title) || pageString("eventsTitle"),
          url: absoluteUrl(routes.event(slug)),
          ...(event.startDate ? { startDate: event.startDate } : {}),
          ...(event.coverImage?.ref ? { imageUrl: sanityImageUrl(event.coverImage.ref) } : {}),
          ...(location ? { locationName: location } : {}),
          ...(t(event.excerpt) ? { description: t(event.excerpt) } : {}),
        })}
      />
      <Section>
        <a
          href={routes.events}
          className="group inline-flex items-center gap-3 font-sans text-xs uppercase tracking-widest text-gold-deep no-underline hover:text-gold"
        >
          <span
            aria-hidden="true"
            className="h-px w-8 bg-gold transition-colors group-hover:bg-gold-deep"
          />
          {pageString("eventsTitle")}
        </a>
        {event.coverImage?.ref ? (
          <Image
            src={event.coverImage.ref}
            alt={t(event.coverImage?.alt) || t(event.title)}
            width={1200}
            height={800}
            priority
            sizes="(max-width: 900px) 100vw, 1180px"
            placeholder={event.coverImage.lqip ? "blur" : "empty"}
            blurDataURL={event.coverImage.lqip}
            className="mt-6 h-auto w-full border border-[var(--dvn-line-soft)] object-cover"
          />
        ) : null}
        {/* #429: künye satırı — tarih · konum (blog detay desenine paralel). */}
        <p className="mt-5 font-sans text-[length:var(--dvn-text-small-size)] leading-[var(--dvn-text-small-lh)] text-muted">
          {dateLabel}
          {location ? ` · ${location}` : ""}
        </p>
        <Heading level="h1" size="lg" className="mt-2">
          {t(event.title)}
        </Heading>
        {t(event.excerpt) ? (
          <Text size="lg" className="mt-4 max-w-3xl">
            {t(event.excerpt)}
          </Text>
        ) : null}
      </Section>

      {blocks.length > 0 ? (
        <Reveal>
          <PortableTextSections blocks={blocks} />
        </Reveal>
      ) : null}

      {event.gallery?.length ? (
        <Reveal>
          <Section>
            <section aria-labelledby="event-gallery">
              <h2
                id="event-gallery"
                className="font-serif text-[length:var(--dvn-text-display-sm-size)] leading-[var(--dvn-text-display-sm-lh)] text-navy"
              >
                {galleryHeading}
              </h2>
              <div className="mt-8">
                <BranchGallery
                  name={t(event.title) || pageString("eventsTitle")}
                  photos={event.gallery}
                  closeLabel={lightboxClose}
                />
              </div>
            </section>
          </Section>
        </Reveal>
      ) : null}

      {/* DSN-24: sayfa sonu dönüşüm bandı. */}
      <CtaBand
        title={homePage?.cta?.title ?? null}
        text={homePage?.cta?.text ?? null}
        phone={settings?.phone}
        actionLabel={t(copy?.ui?.appointmentCta)}
      />
    </>
  );
}
