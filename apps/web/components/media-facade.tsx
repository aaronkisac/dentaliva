"use client";

import { useState } from "react";

import { uiString } from "../src/ui-strings";

/**
 * DSN-111: tıkla-oynat medya kabuğu — ilk boyamada yalnız poster yüklenir
 * (uzaktan iframe YOK — ana sayfa uzaktan frame ile açılmaz, LCP korunur);
 * tıklamada gömme iframe SAYFA İÇİNDE açılır. Bilinçli olarak <a> yok,
 * target=_blank yok — sayfa asla yönlendirmez (issue #439).
 *
 * DSN-116: A düzeninin kart dili — beyaz halka oynat düğmesi (orijinal site
 * referansı), sol üstte platform etiketi, sağ altta İZLE çıkartması, sol
 * altta başlık. Chrome'lar isteğe bağlıdır; verilmezse yalnız poster + halka
 * basılır.
 *
 * DSN-117 (issue #453): youtube-facade buraya genelleştirildi — Aaron "insta
 * çerçevesindeki yazılar kalksın, YouTube'daki gibi video üzerinde olsun,
 * video başlayınca gitsin" → Instagram kartı da CRM kapağı + başlık overlay +
 * İZLE ile tıkla-oynat olur; iframe'e geçildiğinde overlay kaybolur. IG embed
 * otomatik oynatma desteklemez: oynatma çerçevenin kendi düğmesiyle başlar.
 */
export function MediaFacade({
  posterUrl,
  playTitle,
  embedSrc,
  embedTitle,
  iframeAllow,
  badge,
  tag,
  tagIcon = "youtube",
  caption,
  imageAlt = "",
}: {
  posterUrl: string;
  playTitle?: string;
  embedSrc: string;
  embedTitle?: string;
  /** YT nocookie allow listesi — IG gibi düz gömmelerde verilmez. */
  iframeAllow?: string;
  /** Sağ alttaki çıkartma metni (örn. "İzle"). */
  badge?: string;
  /** Sol üstteki platform etiketi (örn. "YouTube"). */
  tag?: string;
  tagIcon?: "youtube" | "instagram";
  /** Sol alttaki başlık — poster üzerindeki kısa metin. */
  caption?: string;
  /** IG kapak alt metni; YT posteri dekoratiftir (alt=""). */
  imageAlt?: string;
}) {
  const [playing, setPlaying] = useState(false);
  const label = playTitle ? uiString("mediaPlayLabel")(playTitle) : uiString("mediaPlayFallback");
  if (playing) {
    return (
      <iframe
        src={embedSrc}
        title={embedTitle || playTitle || uiString("patientVideoAlt")}
        {...(iframeAllow ? { allow: iframeAllow } : {})}
        allowFullScreen
        className="h-full w-full border-0"
      />
    );
  }
  return (
    <button
      type="button"
      onClick={() => setPlaying(true)}
      aria-label={label}
      className="group relative block h-full w-full cursor-pointer overflow-hidden"
    >
      {/* Poster: YT'de i.ytimg.com hqdefault (4:3 kaynağı kutuda kırpılır);
          IG'de CRM kapağı (sanityImageUrl ile önceden kurulmuş CDN adresi).
          CSP img-src izinleri PRF-1'den beri mevcut. */}
      <img
        src={posterUrl}
        alt={imageAlt}
        loading="lazy"
        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
      />
      {/* Okunurluk: alttan navy degrade (açık posterlerde buton kontrastı). */}
      <span
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-navy/70 via-navy/15 to-transparent"
      />
      {tag ? (
        <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-navy/75 px-2.5 py-1 font-sans text-[11px] font-semibold uppercase tracking-widest text-white/90">
          {tagIcon === "instagram" ? (
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              className="h-3 w-3"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <rect x="3.5" y="3.5" width="17" height="17" rx="4.5" />
              <circle cx="12" cy="12" r="4" />
              <circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" aria-hidden="true" className="h-3 w-3 fill-current">
              <path d="M21.6 7.2a2.5 2.5 0 0 0-1.76-1.77C18.28 5 12 5 12 5s-6.28 0-7.84.43A2.5 2.5 0 0 0 2.4 7.2A26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.76 1.77C5.72 19 12 19 12 19s6.28 0 7.84-.43a2.5 2.5 0 0 0 1.76-1.77A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8ZM10 15V9l5.2 3Z" />
            </svg>
          )}
          {tag}
        </span>
      ) : null}
      <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-white/90 bg-navy/30 text-white transition-all duration-300 group-hover:border-gold-soft group-hover:bg-gold group-focus-visible:border-gold-soft group-focus-visible:bg-gold">
          <svg viewBox="0 0 24 24" aria-hidden="true" className="ml-1 h-7 w-7 fill-current">
            <path d="M8 5v14l11-7z" />
          </svg>
        </span>
      </span>
      {caption ? (
        <span className="absolute bottom-3.5 left-4 right-24 text-left font-sans text-[13px] font-semibold leading-snug text-white [text-shadow:0_1px_8px_rgba(28,22,16,0.55)]">
          {caption}
        </span>
      ) : null}
      {badge ? (
        <span className="absolute bottom-4 right-0 inline-flex items-center gap-2 border-l-[3px] border-gold bg-navy px-3 py-2 font-sans text-[11px] font-bold uppercase tracking-[0.16em] text-white shadow-[var(--dvn-shadow-soft)] transition-transform duration-300 group-hover:-translate-x-1">
          <svg viewBox="0 0 24 24" aria-hidden="true" className="h-3.5 w-3.5 fill-gold">
            <path d="M8 5v14l11-7z" />
          </svg>
          {badge}
        </span>
      ) : null}
    </button>
  );
}
