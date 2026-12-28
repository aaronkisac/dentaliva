import type { Metadata } from "next";

import { Reveal, Section, Text } from "@dentaliva/ui";

import { PageHero } from "../../components/page-hero";
import { CtaBand } from "../../components/cta-band";
import { EventCard } from "../../components/event-card";
import { t } from "../../src/i18n";

import {
  fetchEvents,
  groupPastEvents,
  groupUpcomingEvents,
  type EventGroup,
} from "../../src/content/events";
import { fetchHomePageDocument, fetchSiteSettings } from "../../src/content/home";
import { fetchSiteCopy } from "../../src/content/site-copy";
import { readClient } from "../../src/sanity";
import { pageMetadata } from "../../src/seo";
import { pageString } from "../../src/page-strings";
import { listingSeo } from "../../src/seo-copy";
import { routes } from "../../src/routes";

// DSN-113: meta'lar siteCopy SEO sekmesinden — boşsa page-strings fallback.
export async function generateMetadata(): Promise<Metadata> {
  const seo = listingSeo(await fetchSiteCopy(readClient), "events");
  return pageMetadata({
    path: routes.events,
    title: seo.title || pageString("eventsTitle"),
    description: seo.description || pageString("eventsDescription"),
  });
}

/**
 * DSN-109: etkinlik listesi — antlara dental-events düzeninin birebir
 * uyarlaması (#431: "soldaki filtreleme/hızlı geçiş linkleri de olacak").
 * İki kolon: SOL sticky hızlı geçiş nav'ı (etiket + anchor linkleri +
 * sayı rozetleri, hover tint — antlara .evn/.evl) + SAĞ id'li bölümler
 * (h2 + kart grid — .evs/.evg; scroll-margin-top ile anchor ofseti).
 * Yaklaşanlar `region` CRM alanına göre bölümlenir (antlara'nın ülke
 * bölümlerinin karşılığı), geçmişler yıl bazlı; veri bölgesizse DSN-108
 * iki-bölüm düzeni aynen korunur (render verinin şeklini izler).
 * Sıfır yeni client yüzeyi — aktif-bölüm izleme JS'siz bırakıldı (hover
 * tint + scroll-smooth CSS yeterli; antlara'nın scrollspy'sı bilinçli
 * kapsam dışı). Mobilde nav üstte yatay chip sırasına düşer.
 */
export default async function EventsPage() {
  const [events, copy, homePage, settings] = await Promise.all([
    fetchEvents(readClient),
    fetchSiteCopy(readClient),
    fetchHomePageDocument(readClient).catch(() => null),
    fetchSiteSettings(readClient),
  ]);

  const upcomingGroups = groupUpcomingEvents(events);
  const pastGroups = groupPastEvents(events);
  const hasEvents = events.length > 0;

  const detailLabel = t(copy?.ui?.eventDetailLink) || undefined;
  const upcomingHeading =
    t(copy?.sectionHeadings?.eventsUpcoming) || pageString("eventsUpcomingHeading");
  const pastHeading = t(copy?.sectionHeadings?.eventsPast) || pageString("eventsPastHeading");
  const quickNavLabel = t(copy?.sectionHeadings?.eventsQuickNav) || pageString("eventsQuickNav");

  // Sol nav girişleri: genel yaklaşan bölümü + bölge grupları + yıl arşivi.
  const navItems: Array<{ id: string; label: string; count: number }> = upcomingGroups.map(
    (group) => ({
      id: group.id,
      label: group.label || upcomingHeading,
      count: group.items.length,
    }),
  );
  const pastNavItems: Array<{ id: string; label: string; count: number }> = pastGroups.map(
    (group) => ({
      id: group.id,
      label: pastHeading + (group.label ? ` — ${group.label}` : ""),
      count: group.items.length,
    }),
  );

  const renderGroup = (group: EventGroup, heading: string) => (
    <section
      key={group.id}
      id={group.id}
      aria-labelledby={`${group.id}-baslik`}
      className="scroll-mt-28"
    >
      <h2
        id={`${group.id}-baslik`}
        className="font-serif text-[length:var(--dvn-text-display-sm-size)] leading-[var(--dvn-text-display-sm-lh)] text-navy"
      >
        {heading}
      </h2>
      <div className="mt-8 grid gap-6 md:grid-cols-2">
        {group.items.map((event) => (
          <EventCard key={event.slug} event={event} detailLabel={detailLabel} />
        ))}
      </div>
    </section>
  );

  return (
    <>
      <PageHero eyebrow="Dentaliva" title={pageString("eventsTitle")} />
      <Reveal>
        <Section>
          {!hasEvents ? (
            <Text className="mt-6">{pageString("eventsEmpty")}</Text>
          ) : (
            <div className="grid gap-10 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-14">
              {/* DSN-109: antlara .evn karşılığı — sticky hızlı geçiş menüsü. */}
              <nav
                aria-label={quickNavLabel}
                className="flex flex-wrap gap-2 lg:sticky lg:top-24 lg:self-start lg:flex-col lg:gap-1"
              >
                <p className="flex w-full items-center gap-3 font-sans text-xs font-semibold uppercase tracking-[0.22em] text-gold-deep max-lg:mb-1">
                  <span aria-hidden="true" className="h-px w-8 bg-gold" />
                  {quickNavLabel}
                </p>
                {[...navItems, ...pastNavItems].map((item) => (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    className="flex items-center justify-between gap-3 rounded-[4px] px-3 py-2.5 font-sans text-sm font-medium text-ink no-underline transition-colors hover:bg-ivory-2 max-lg:border max-lg:border-[var(--dvn-line-soft)] lg:w-full"
                  >
                    <span>{item.label}</span>
                    <span aria-hidden="true" className="text-xs text-muted">
                      {item.count}
                    </span>
                  </a>
                ))}
              </nav>
              {/* DSN-109: antlara .evm karşılığı — bölümler tek sütun yığılır. */}
              <div className="flex min-w-0 flex-col gap-16">
                {upcomingGroups.map((group) => renderGroup(group, group.label || upcomingHeading))}
                {pastGroups.map((group) =>
                  renderGroup(group, group.label ? `${pastHeading} — ${group.label}` : pastHeading),
                )}
              </div>
            </div>
          )}
        </Section>
      </Reveal>
      <CtaBand
        title={homePage?.cta?.title ?? null}
        text={homePage?.cta?.text ?? null}
        phone={settings?.phone}
      />
    </>
  );
}
