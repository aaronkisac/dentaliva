import Image from "next/image";

import { Link } from "@dentaliva/ui";
import { site } from "../src/config";
import type { EventListItem } from "../src/content/events";
import { t } from "../src/i18n";
import { routes } from "../src/routes";
import { clampWords } from "./treatment-card";

/**
 * #429: etkinlik kartı — antlara'nın şehir-etkinlik dilinin Dentaliva
 * uyarlaması. Kart yüzeyi DSN-107 kanonik kart dili (hairline border + beyaz
 * yüzey + dolgu — blog'un kartsız portre düzeni değil: etkinlik yatay
 * landscape fotoğrafla gelir ve tarih·konum künyesi yüzey ister). Görsel
 * 3:2; görselsiz etkinlikte navy zeminde serif altın tarih monogramı (blog
 * monogram deseni). Tamamı tek link; `hover:no-underline` sızıntı kilidi
 * (DSN-107 dersi), tek bilinçli alt çizgi Detay etiketinde (group-hover).
 */

/** "2026-03-12T18:00:00Z" → "12 Mart 2026" (site dili). */
export function formatEventDate(startDate: string, locale = site.defaultLocale): string {
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(startDate));
}

export function EventCard({ event, detailLabel }: { event: EventListItem; detailLabel?: string }) {
  const title = t(event.title);
  const location = t(event.location);
  const excerpt = t(event.excerpt);

  return (
    <Link
      href={routes.event(event.slug ?? "")}
      className={
        "group block rounded-[4px] border border-[var(--dvn-line-soft)] bg-white p-5 pb-6 hover:no-underline"
      }
    >
      {event.coverImage?.ref ? (
        <div className="relative aspect-[3/2] w-full overflow-hidden rounded-[4px] bg-navy">
          <Image
            src={event.coverImage.ref}
            alt={t(event.coverImage.alt) || title}
            fill
            sizes="(max-width: 768px) 100vw, 33vw"
            placeholder={event.coverImage.lqip ? "blur" : "empty"}
            blurDataURL={event.coverImage.lqip}
            className="object-cover transition-transform duration-500 group-hover:scale-[1.04] motion-reduce:transform-none"
          />
        </div>
      ) : (
        <div
          className="flex aspect-[3/2] w-full items-center justify-center rounded-[4px] bg-navy"
          aria-hidden="true"
        >
          <span className="font-serif text-5xl text-gold-soft">
            {event.startDate ? formatEventDate(event.startDate).split(" ")[0] : "—"}
          </span>
        </div>
      )}
      {event.startDate ? (
        <p className="mt-5 font-sans text-xs font-semibold uppercase tracking-[0.14em] text-ink">
          {formatEventDate(event.startDate)}
        </p>
      ) : null}
      {location ? (
        <p className="mt-1 font-sans text-xs uppercase tracking-[0.14em] text-muted">{location}</p>
      ) : null}
      <h3 className="mt-2 font-serif text-[length:var(--dvn-text-title-size)] leading-[var(--dvn-text-title-lh)] text-navy [text-wrap:balance] group-hover:text-gold-deep">
        {title}
      </h3>
      {excerpt ? (
        <p className="mt-2 font-sans text-sm leading-relaxed text-ink">{clampWords(excerpt, 18)}</p>
      ) : null}
      {detailLabel ? (
        <span className="mt-3 font-sans text-sm font-semibold text-gold-deep underline-offset-4 group-hover:underline">
          {detailLabel}
        </span>
      ) : null}
    </Link>
  );
}
