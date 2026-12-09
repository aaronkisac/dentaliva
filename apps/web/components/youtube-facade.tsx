"use client";

import { useState } from "react";

import { uiString } from "../src/ui-strings";

/**
 * DSN-111: tıkla-oynat YouTube kabuğu. İlk boyamada yalnız poster yüklenir
 * (uzaktan iframe YOK — ana sayfa onlarca uzaktan frame ile açılmaz, LCP
 * korunur); tıklamada youtube-nocookie iframe SAYFA İÇİNDE açılır. Bilinçli
 * olarak <a> yok, target=_blank yok — sayfa asla yönlendirmez (issue #439).
 */
export function YouTubeFacade({ id, title }: { id: string; title?: string }) {
  const [playing, setPlaying] = useState(false);
  const label = title ? uiString("mediaPlayLabel")(title) : uiString("mediaPlayFallback");
  if (playing) {
    return (
      <iframe
        src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1`}
        title={title || uiString("patientVideoAlt")}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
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
      {/* Poster: i.ytimg.com hqdefault her video için mevcuttur (4:3 kaynağı
          16:9 kutuda kırpılır); CSP img-src izni PRF-1'den beri var. */}
      <img
        src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`}
        alt=""
        loading="lazy"
        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
      />
      {/* Okunurluk: alttan navy degrade (açık posterlerde buton kontrastı). */}
      <span
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-navy/70 via-navy/15 to-transparent"
      />
      <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-gold text-navy shadow-[var(--dvn-shadow-lift)] transition-transform duration-300 group-hover:scale-110 group-focus-visible:scale-110">
          <svg viewBox="0 0 24 24" aria-hidden="true" className="ml-1 h-7 w-7 fill-current">
            <path d="M8 5v14l11-7z" />
          </svg>
        </span>
      </span>
    </button>
  );
}
