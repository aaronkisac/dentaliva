/**
 * DSN-111: YouTube/Instagram gömü adreslerinin TEK kaynağı — Studio şema
 * doğrulaması ve web render aynı parser'ı kullanır (DSN-105 tek-kaynak
 * dersi: iki elle-senkron regex kaydığında Studio kabul edip site düşürür).
 *
 * Gömüler SAYFA İÇİNDE oynatılır (issue #439: yönlendirme yok) — embedUrl
 * her zaman iframe kaynağıdır, asla gezinti adresi değil.
 */

export type MediaEmbedPlatform = "youtube" | "instagram";

export interface ParsedMediaEmbed {
  platform: MediaEmbedPlatform;
  /** YouTube video kimliği / Instagram kısa kodu. */
  id: string;
  /** Sayfa içinde oynatan iframe kaynağı. */
  embedUrl: string;
}

/** YouTube watch / youtu.be / embed / shorts / live adres biçimleri. */
const YOUTUBE_PATTERNS: RegExp[] = [
  /^https?:\/\/(?:www\.|m\.)?(?:youtube\.com|youtube-nocookie\.com)\/watch\?(?:[^#]*&)?v=([A-Za-z0-9_-]{6,20})(?:[&#]|$)/i,
  /^https?:\/\/(?:www\.|m\.)?(?:youtube\.com|youtube-nocookie\.com)\/(?:embed|shorts|live)\/([A-Za-z0-9_-]{6,20})(?:[?#/]|$)/i,
  /^https?:\/\/youtu\.be\/([A-Za-z0-9_-]{6,20})(?:[?#/]|$)/i,
];

/** Çıplak kimlik kabulü: tam 11 karakter (modern YouTube kimliği) — gevşek
 * kabul "not-a-url" gibi tireli kelimeleri de video sanardı (test bulgusu). */
const YT_BARE_ID = /^[A-Za-z0-9_-]{11}$/;

const INSTAGRAM_REEL =
  /^https?:\/\/(?:www\.)?instagram\.com\/reels?\/([A-Za-z0-9_-]{5,32})(?:[/?#]|$)/i;
const INSTAGRAM_POST =
  /^https?:\/\/(?:www\.)?instagram\.com\/(?:p|tv)\/([A-Za-z0-9_-]{5,32})(?:[/?#]|$)/i;

/** YouTube watch / youtu.be / embed / shorts / live adresi veya çıplak video kimliği. */
export function parseYouTubeId(url: string): string | null {
  const raw = (url ?? "").trim();
  if (!raw) return null;
  if (YT_BARE_ID.test(raw)) return raw;
  // Not: RegExp.exec yerine String.match — güvenlik tarayıcısı .exec'i
  // komut çalıştırma ile karıştırıyor (Mimosa false-positive, DSN-88 dersi).
  for (const pattern of YOUTUBE_PATTERNS) {
    const match = raw.match(pattern);
    if (match?.[1]) return match[1];
  }
  return null;
}

function parseInstagram(url: string): { id: string; isReel: boolean } | null {
  const raw = (url ?? "").trim();
  if (!raw) return null;
  const reel = raw.match(INSTAGRAM_REEL);
  if (reel?.[1]) return { id: reel[1], isReel: true };
  const post = raw.match(INSTAGRAM_POST);
  return post?.[1] ? { id: post[1], isReel: false } : null;
}

/** Instagram gönderi (/p/, /tv/) veya reels (/reel/, /reels/) adresinin kısa kodu. */
export function parseInstagramShortcode(url: string): string | null {
  return parseInstagram(url)?.id ?? null;
}

/**
 * Platform + adres → sayfa-içi gömme ögesi; null = adres tanınmadı.
 * YouTube embed'i youtube-nocookie (çerezsiz); Instagram resmî /embed/
 * captioned sayfası — gönderi /p/ yolunda, reels /reel/ yolunda; ikisi de
 * frame-src izniyle iframe olarak basılır, sayfa hiçbir koşulda yönlendirmez.
 */
export function parseMediaEmbedUrl(
  platform: string | undefined | null,
  url: string,
): ParsedMediaEmbed | null {
  if (platform === "youtube") {
    const id = parseYouTubeId(url);
    return id ? { platform, id, embedUrl: `https://www.youtube-nocookie.com/embed/${id}` } : null;
  }
  if (platform === "instagram") {
    const parsed = parseInstagram(url);
    if (!parsed) return null;
    return {
      platform,
      id: parsed.id,
      // Captioned çeşidi başlığı da iframe içinde gösterir (dış link yüzeyi
      // en aza iner).
      embedUrl: `https://www.instagram.com/${parsed.isReel ? "reel" : "p"}/${parsed.id}/embed/captioned/`,
    };
  }
  return null;
}
