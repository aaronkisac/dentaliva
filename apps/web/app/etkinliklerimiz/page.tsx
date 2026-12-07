import type { Metadata } from "next";

import { Reveal, Section, Text } from "@dentaliva/ui";

import { PageHero } from "../../components/page-hero";
import { CtaBand } from "../../components/cta-band";
import { EventCard } from "../../components/event-card";
import { pageString } from "../../src/page-strings";
import { t } from "../../src/i18n";

import { fetchEvents, splitEvents } from "../../src/content/events";
import { fetchHomePageDocument, fetchSiteSettings } from "../../src/content/home";
import { fetchSiteCopy } from "../../src/content/site-copy";
import { readClient } from "../../src/sanity";
import { pageMetadata } from "../../src/seo";
import { routes } from "../../src/routes";

export const metadata: Metadata = pageMetadata({
  path: routes.events,
  title: pageString("eventsTitle"),
  description: pageString("eventsDescription"),
});

/**
 * #429: etkinlik listesi — antlara dental events referansının Dentaliva
 * uyarlaması. Yaklaşanlar (en yakın tarih başta) ve geçmişler (arşiv, en yeni
 * başta) CMS `status` alanından ayrılır; bölüm başlıkları siteCopy'den,
 * yapısal fallback pageStrings (eu/nl veri girene kadar kapalı — features
 * bayrağı segmenti budar). Veri yoksa tek boş durum metni — ornek/test
 * verisi girilmez (DSN-95/100 dersi). Sıfır yeni client yüzeyi.
 */
export default async function EventsPage() {
  const [events, copy, homePage, settings] = await Promise.all([
    fetchEvents(readClient),
    fetchSiteCopy(readClient),
    fetchHomePageDocument(readClient).catch(() => null),
    fetchSiteSettings(readClient),
  ]);

  const { upcoming, past } = splitEvents(events);
  const detailLabel = t(copy?.ui?.eventDetailLink) || undefined;
  const upcomingHeading =
    t(copy?.sectionHeadings?.eventsUpcoming) || pageString("eventsUpcomingHeading");
  const pastHeading = t(copy?.sectionHeadings?.eventsPast) || pageString("eventsPastHeading");

  return (
    <>
      <PageHero eyebrow="Dentaliva" title={pageString("eventsTitle")} />
      <Reveal>
        <Section>
          {events.length === 0 ? (
            <Text className="mt-6">{pageString("eventsEmpty")}</Text>
          ) : (
            <>
              {upcoming.length > 0 ? (
                <section aria-labelledby="events-upcoming">
                  <h2
                    id="events-upcoming"
                    className="font-serif text-[length:var(--dvn-text-display-sm-size)] leading-[var(--dvn-text-display-sm-lh)] text-navy"
                  >
                    {upcomingHeading}
                  </h2>
                  <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {upcoming.map((event) => (
                      <EventCard key={event.slug} event={event} detailLabel={detailLabel} />
                    ))}
                  </div>
                </section>
              ) : null}
              {past.length > 0 ? (
                <section aria-labelledby="events-past" className="mt-16">
                  <h2
                    id="events-past"
                    className="font-serif text-[length:var(--dvn-text-display-sm-size)] leading-[var(--dvn-text-display-sm-lh)] text-navy"
                  >
                    {pastHeading}
                  </h2>
                  <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {past.map((event) => (
                      <EventCard key={event.slug} event={event} detailLabel={detailLabel} />
                    ))}
                  </div>
                </section>
              ) : null}
            </>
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
