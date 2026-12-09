import { Heading, Section } from "@dentaliva/ui";
import { parseMediaEmbedUrl, type ParsedMediaEmbed } from "@dentaliva/sanity-schema/media-url";

import { t } from "../../src/i18n";
import { uiString } from "../../src/ui-strings";
import type { MediaEmbedItem } from "../../src/content/home";
import { YouTubeFacade } from "../youtube-facade";

/**
 * DSN-111: ana sayfa medya gömüleri — YouTube videoları + Instagram
 * gönderileri TEK grid'de. Sıra CRM dizisinden gelir (sürükle-bırak);
 * görünürlük öge bazlı 'Gizle' (GROQ'ta filtrelenir) + bölüm bazlı
 * hiddenSections ile kontrol edilir.
 *
 * Yönlendirme YOK (issue #439): YouTube tıkla-oynat facade ile sayfa içinde
 * açılır; Instagram resmî /embed/captioned iframe'i (lazy) sayfa içinde
 * basılır. Bölüm markup'ında bilinçli olarak HİÇBİR <a> yok — test kilidi
 * (media-embeds.test.tsx) bunu zorunlu kılar. Tanınmayan adresler sessizce
 * düşer (Studio validator'u zaten reddeder — çift güvence).
 * Başlık copy'siz basılmaz; veri yoksa bölüm render edilmez.
 */
export function MediaEmbedsSection({
  items,
  eyebrow,
  heading,
}: {
  items: MediaEmbedItem[];
  eyebrow?: string;
  heading?: string;
}) {
  const embeds = items
    .map((item) => ({ item, parsed: parseMediaEmbedUrl(item.platform, item.url ?? "") }))
    .filter(
      (entry): entry is { item: MediaEmbedItem; parsed: ParsedMediaEmbed } => entry.parsed !== null,
    );
  if (embeds.length === 0) return null;
  return (
    <Section className="bg-white">
      {eyebrow ? (
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="h-px w-8 bg-gold" />
          <p className="font-sans text-xs uppercase tracking-widest text-gold-deep">{eyebrow}</p>
        </div>
      ) : null}
      {heading ? (
        <Heading level="h2" size="md" className={eyebrow ? "mt-4 max-w-2xl" : "max-w-2xl"}>
          {heading}
        </Heading>
      ) : null}
      {/* items-start: YouTube (16:9) ile Instagram (portre) kartları aynı
          satırda farklı boylarda kalır — eşit-esnetme yok. Mobilde tek kolon. */}
      <div className="mt-8 grid items-start gap-6 md:grid-cols-2">
        {embeds.map(({ item, parsed }, index) => {
          const caption = t(item.caption);
          const isYouTube = parsed.platform === "youtube";
          return (
            <article
              key={`${parsed.platform}-${parsed.id}-${index}`}
              className="overflow-hidden rounded-[4px] border border-[var(--dvn-line-soft)] bg-white"
            >
              <div className={isYouTube ? "aspect-video" : "h-[540px] sm:h-[600px]"}>
                {isYouTube ? (
                  <YouTubeFacade id={parsed.id} title={caption || undefined} />
                ) : (
                  /* Resmî embed sayfası (captioned): gönderi + başlık iframe
                      içinde; lazy — viewport'a yaklaşınca yüklenir. */
                  <iframe
                    src={parsed.embedUrl}
                    title={caption || uiString("instagramEmbedAria")}
                    loading="lazy"
                    allowFullScreen
                    className="h-full w-full border-0"
                  />
                )}
              </div>
              {caption ? (
                <p className="border-t border-[var(--dvn-line-soft)] px-5 py-4 font-sans text-sm leading-relaxed text-navy">
                  {caption}
                </p>
              ) : null}
            </article>
          );
        })}
      </div>
    </Section>
  );
}
