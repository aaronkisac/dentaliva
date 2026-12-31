import { Heading, Section } from "@dentaliva/ui";
import { parseMediaEmbedUrl, type ParsedMediaEmbed } from "@dentaliva/sanity-schema/media-url";

import { t } from "../../src/i18n";
import { splitByLimit } from "../../src/content/media";
import { sanityImageUrl } from "../../src/seo";
import { uiString } from "../../src/ui-strings";
import type { MediaEmbedItem } from "../../src/content/home";
import { MediaFacade } from "../media-facade";
import { MediaGrid } from "../media-grid";

/**
 * DSN-116 (issue #451): Aaron "youtube ve instagramdakileri ayiralım" —
 * DSN-111'in tek karışık grid'i iki ayrı bloğa bölündü: üstte YouTube
 * ızgarası (A düzeni: 3 kolon, İZLE çıkartması, tıkla-oynat facade),
 * altta ayrı bir Instagram şeridi. İki liste de CRM dizisinden gelir
 * (sürükle-bırak); öge bazlı 'Gizle' GROQ'ta filtrelenir; "anasayfa
 * limiti" splitByLimit ile uygulanır — kalan videolar "Daha Fazlasını
 * Keşfedin" ile AYNI bölümde açılır (yönlendirme yok, issue #439).
 *
 * DSN-117 (issue #453): Aaron "insta çerçevesindeki yazılar kalksın,
 * YouTube'daki gibi video üzerinde olsun, video başlayınca gitsin" — kapak
 * görseli dolu IG kartı YouTube kartlarıyla AYNI kabukta (MediaFacade):
 * kapak + başlık overlay + İZLE, tıklamada iframe'e geçilir ve overlay
 * kaybolur; başlık bandı bu durumda basılmaz. Kapağı olmayan öge eski
 * davranışta kalır (iframe + alt başlık bandı) — fallback.
 *
 * Bölüm markup'ında bilinçli olarak HİÇBİR <a> yok — test kilidi
 * (media-embeds.test.tsx) bunu zorunlu kılar. Tanınmayan adresler sessizce
 * düşer (Studio validator'u zaten reddeder — çift güvence). Başlık copy'siz
 * basılmaz; her iki liste de boşsa bölüm render edilmez.
 */

const YT_IFRAME_ALLOW =
  "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen";

export function MediaEmbedsSection({
  videos,
  videoLimit,
  instagram,
  instagramLimit,
  eyebrow,
  heading,
  lead,
  instagramEyebrow,
  instagramHeading,
}: {
  videos: MediaEmbedItem[];
  videoLimit?: number;
  instagram: MediaEmbedItem[];
  instagramLimit?: number;
  eyebrow?: string;
  heading?: string;
  lead?: string;
  instagramEyebrow?: string;
  instagramHeading?: string;
}) {
  const parsedVideos = parsePlatform(videos, "youtube");
  const parsedInstagram = parsePlatform(instagram, "instagram");
  if (parsedVideos.length === 0 && parsedInstagram.length === 0) return null;

  const { visible } = splitByLimit(parsedVideos, videoLimit);
  const igMax =
    typeof instagramLimit === "number" && Number.isFinite(instagramLimit)
      ? Math.max(0, Math.floor(instagramLimit))
      : 1;
  const igItems = parsedInstagram.slice(0, igMax);
  const showVideos = parsedVideos.length > 0;

  return (
    <Section className="bg-white">
      {showVideos ? (
        <>
          {eyebrow ? (
            <div className="flex items-center justify-center gap-3">
              <span aria-hidden="true" className="h-px w-8 bg-gold" />
              <p className="font-sans text-xs uppercase tracking-widest text-gold-deep">
                {eyebrow}
              </p>
            </div>
          ) : null}
          {heading ? (
            <Heading
              level="h2"
              size="md"
              className={`mx-auto max-w-2xl text-center ${eyebrow ? "mt-4" : ""}`}
            >
              {heading}
            </Heading>
          ) : null}
          {lead ? (
            <p className="mx-auto mt-4 max-w-2xl text-center font-sans text-sm leading-relaxed text-muted">
              {lead}
            </p>
          ) : null}
          {/* DSN-116: limit — ilk `videoLimit` kart doğrudan görünür, kalanı
              MediaGrid'in düğmesiyle aynı bölümde açılır. */}
          <MediaGrid limit={visible.length} gridId="media-video-grid">
            {parsedVideos.map(({ item, parsed }, index) => {
              const caption = t(item.caption);
              return (
                <div key={`${parsed.id}-${index}`} className="aspect-video">
                  <MediaFacade
                    posterUrl={`https://i.ytimg.com/vi/${parsed.id}/hqdefault.jpg`}
                    playTitle={caption || undefined}
                    embedSrc={`https://www.youtube-nocookie.com/embed/${parsed.id}?autoplay=1&rel=0&modestbranding=1`}
                    embedTitle={caption || uiString("patientVideoAlt")}
                    iframeAllow={YT_IFRAME_ALLOW}
                    tag="YouTube"
                    badge={uiString("mediaIzleBadge")}
                    caption={caption || undefined}
                  />
                </div>
              );
            })}
          </MediaGrid>
        </>
      ) : null}
      {igItems.length > 0 ? (
        <div className={showVideos ? "mt-16" : ""}>
          {instagramEyebrow ? (
            <div className="flex items-center gap-3">
              <span aria-hidden="true" className="h-px w-8 bg-gold" />
              <p className="font-sans text-xs uppercase tracking-widest text-gold-deep">
                {instagramEyebrow}
              </p>
            </div>
          ) : null}
          {instagramHeading ? (
            <Heading level="h3" size="sm" className={`max-w-2xl ${instagramEyebrow ? "mt-4" : ""}`}>
              {instagramHeading}
            </Heading>
          ) : null}
          {/* DSN-117: kapak doluysa YouTube kart dili (kapak-üstü başlık +
              İZLE, tıklamada iframe'e geçilir ve overlay kaybolur — IG embed
              otomatik oynatma desteklemez, oynatma çerçevenin kendi düğmesiyle
              başlar); kapak boşsa resmî captioned iframe + alt başlık bandı
              (fallback). Şerit kendi limitine göre kırpılır (genişletme yok;
              DSN-116 kararı). */}
          <div className="mt-8 grid items-start gap-6 md:grid-cols-2">
            {igItems.map(({ item, parsed }, index) => {
              const caption = t(item.caption);
              const embedTitle = caption || uiString("instagramEmbedAria");
              const posterRef = item.poster?.ref;
              return (
                <article
                  key={`${parsed.id}-${index}`}
                  className="overflow-hidden rounded-[4px] border border-[var(--dvn-line-soft)] bg-white"
                >
                  {posterRef ? (
                    <div className="h-[540px] sm:h-[600px]">
                      <MediaFacade
                        posterUrl={sanityImageUrl(posterRef, 900)}
                        playTitle={embedTitle}
                        embedSrc={parsed.embedUrl}
                        embedTitle={embedTitle}
                        tag="Instagram"
                        tagIcon="instagram"
                        badge={uiString("mediaIzleBadge")}
                        caption={caption || undefined}
                        imageAlt={t(item.poster?.alt) || ""}
                      />
                    </div>
                  ) : (
                    <div className="h-[540px] sm:h-[600px]">
                      <iframe
                        src={parsed.embedUrl}
                        title={embedTitle}
                        loading="lazy"
                        allowFullScreen
                        className="h-full w-full border-0"
                      />
                    </div>
                  )}
                  {caption && !posterRef ? (
                    <p className="border-t border-[var(--dvn-line-soft)] px-5 py-4 font-sans text-sm leading-relaxed text-navy">
                      {caption}
                    </p>
                  ) : null}
                </article>
              );
            })}
          </div>
        </div>
      ) : null}
    </Section>
  );
}

/** Adresleri tek platform için çözümler; tanınmayanlar sessizce düşer. */
function parsePlatform(
  items: MediaEmbedItem[],
  platform: "youtube" | "instagram",
): Array<{ item: MediaEmbedItem; parsed: ParsedMediaEmbed }> {
  return items
    .map((item) => ({ item, parsed: parseMediaEmbedUrl(platform, item.url ?? "") }))
    .filter(
      (entry): entry is { item: MediaEmbedItem; parsed: ParsedMediaEmbed } => entry.parsed !== null,
    );
}
