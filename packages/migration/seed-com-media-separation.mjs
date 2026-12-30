#!/usr/bin/env node
/**
 * DSN-116 — com ana sayfa medya ayrımı tohumu (issue #451).
 *
 * Aaron: "youtube ve instagramdakileri ayıralım; CRM'de listeleyip
 * kısıtlamayla ana sayfaya embed edelim". Şema artık videoEmbeds +
 * instagramEmbeds + iki limit; eski tek mediaEmbeds alanı formdan kalktı.
 *
 * Bu script (seed-com-media-embeds.mjs'in yerini alır):
 *  1. videoEmbeds — videoTestimonials'daki GERÇEK hasta videolarını
 *     (youtubeId'li testimonial dokümanları) tek CRM listesine taşır
 *     (youtubeId'ye göre tekilleştirir). Böylece dışarı linklenen eski
 *     bölümün içeriği sayfa içinde oynar (issue #439).
 *  2. instagramEmbeds — eski mediaEmbeds'teki örnek Instagram reels'ini
 *     taşır (başlıktaki "Örnek — " öneki ve "(Instagram)" eki kırpılır).
 *  3. videoEmbedsLimit = 3, instagramEmbedsLimit = 1 (yalnız eksikse).
 *  4. siteCopy.sectionHeadings.* yeni anahtarlar (yalnız eksikse — mevcut
 *     değer EZİLMEZ).
 *  5. DSN-117: kapağı olmayan IG ögesine gerçek reels kapağı yüklenir
 *     (assets/instagram-avcilar-reel-kapak.jpg, committed) — Aaron "yazı
 *     videonun üzerinde olsun, video başlayınca gitsin"; upload yalnız
 *     --apply'de (DSN-98: dry-run side-effect'siz).
 *
 * seed-com-hero-carousel deseni: PATCH-never-replace, dry-run default
 * (--apply ile yazar), idempotent (listeler doluysa EZMEZ — --force şart).
 */
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { createRequire } from "node:module";

// pnpm strict resolution: @sanity/client yalnız apps/web'de declared
// (DSN-45 dersi) — resolve base'i web paketi yapılır.
const require = createRequire(new URL("../../apps/web/package.json", import.meta.url));
const { createClient } = require("@sanity/client");

const APPLY = process.argv.includes("--apply");
const FORCE = process.argv.includes("--force");
const PROJECT_ID = process.env.MIGRATION_PROJECT_ID ?? "86x2hbzv";
const DATASET = process.env.MIGRATION_DATASET ?? "production";
const API_VERSION = "2024-10-01";

function readToken() {
  // Sanity CLI oturum token'ı (#200 deseni): config.json'da token düz string
  // olabileceği gibi {value} sarmalısında da olabilir.
  for (const p of [
    join(homedir(), ".config", "sanity", "config.json"),
    join(homedir(), "AppData", "Local", "sanity", "config.json"),
  ]) {
    try {
      const raw = JSON.parse(readFileSync(p, "utf8"));
      const tok =
        raw.authToken && typeof raw.authToken === "object"
          ? (raw.authToken.value ?? null)
          : (raw.authToken ?? null);
      if (typeof tok === "string" && tok.length > 10) return tok;
    } catch {
      /* sonraki yol */
    }
  }
  console.error("Sanity CLI oturum token'ı bulunamadı (config.json yolları tarandı).");
  process.exit(1);
}

const client = createClient({
  projectId: PROJECT_ID,
  dataset: DATASET,
  apiVersion: API_VERSION,
  token: readToken(),
  useCdn: false,
});

// Ana doküman: com'da published homePage yok, draft var (DSN-77 dersi (a)).
async function homeId() {
  const draft = await client.fetch(`*[_type == "homePage" && _id == "drafts.homePage"][0]{_id}`);
  if (draft) return draft._id;
  const published = await client.fetch(`*[_type == "homePage"][0]{_id}`);
  if (!published) {
    console.error("homePage dokümanı bulunamadı — önce DSN-84/89 seed'leri koşmalı.");
    process.exit(1);
  }
  console.log(
    `UYARI: published homePage kullanılıyor (${published._id}) — com'da draft beklenirdi.`,
  );
  return published._id;
}

async function copyId() {
  const doc = await client.fetch(`*[_type == "siteCopy"][0]{_id}`);
  if (!doc) {
    console.error("siteCopy dokümanı bulunamadı.");
    process.exit(1);
  }
  return doc._id;
}

const COPY = {
  "sectionHeadings.mediaVideosEyebrow": { tr: "Hasta Videoları", en: "Patient Videos" },
  "sectionHeadings.mediaVideosHeading": {
    tr: "Hastalarımızın Görüşleri",
    en: "What Our Patients Say",
  },
  "sectionHeadings.mediaVideosLead": {
    tr: "Değerli hastalarımız, hayal ettiğiniz gülüşe kavuştuğunuzu görmek bizleri çok mutlu etti. Dentaliva Ağız ve Diş Kliniği olarak bu özel yolculukta sizlere eşlik etmekten ve her birinizin yüzündeki gülümsemeyi yeniden inşa etmekten onur duyuyoruz. Kliniğimizi tercih ederek bize duyduğunuz güven için içtenlikle teşekkür ederiz.",
    en: "Dear patients, seeing you achieve the smile you dreamed of makes us truly happy. As Dentaliva Oral and Dental Clinic, we are honoured to accompany you on this special journey and to rebuild the smile on each of your faces. We sincerely thank you for the trust you placed in us by choosing our clinic.",
  },
  "sectionHeadings.mediaInstagramEyebrow": { tr: "Reels", en: "Reels" },
  "sectionHeadings.mediaInstagramHeading": {
    tr: "Kliniğimizden anlar",
    en: "Moments from our clinic",
  },
};

const patches = {};

const id = await homeId();
const current = await client.fetch(
  `*[_type == "homePage" && _id == $id][0]{ videoEmbeds, instagramEmbeds, videoEmbedsLimit, instagramEmbedsLimit, mediaEmbeds }`,
  { id },
);

// 1) Gerçek hasta videoları — testimonials'taki youtubeId'li dokümanlardan.
if (Array.isArray(current?.videoEmbeds) && current.videoEmbeds.length > 0 && !FORCE) {
  console.log("videoEmbeds zaten dolu — EZMEDİM (--force ile ezebilirsin).");
} else {
  const testimonials = await client.fetch(
    `*[_type == "testimonial" && defined(youtubeId)] | order(_createdAt asc){ author, youtubeId }`,
  );
  const seen = new Set();
  const items = [];
  for (const t of testimonials) {
    if (!t.youtubeId || seen.has(t.youtubeId)) continue;
    seen.add(t.youtubeId);
    items.push({
      _type: "videoEmbedItem",
      _key: `video-${t.youtubeId}`,
      url: `https://www.youtube.com/watch?v=${t.youtubeId}`,
      caption: { _type: "localeString", tr: t.author ?? "Hasta videosu" },
      hidden: false,
    });
  }
  if (items.length === 0) {
    console.error("youtubeId'li testimonial bulunamadı — videoEmbeds boş kalacak.");
  } else {
    patches["videoEmbeds"] = items;
    console.log(`videoEmbeds: ${items.length} gerçek hasta videosu (testimonials'tan taşındı).`);
  }
}

// 2) Örnek Instagram reels — eski mediaEmbeds'ten taşınır.
// DSN-117: kapağı olmayan IG ögesine gerçek reels kapağı (committed asset
// dosyası packages/migration/assets altında) yüklenir — Aaron "yazı videonun
// üzerinde olsun, video başlayınca gitsin" → kapak + başlık overlay + İZLE.
async function coverPoster() {
  // DSN-98 dersi: dry-run side-effect'siz olmalı — asset upload yalnız --apply.
  if (!APPLY) {
    console.log(
      "  (dry-run) IG kapağı --apply'de assets/instagram-avcilar-reel-kapak.jpg'den yüklenecek.",
    );
    return null;
  }
  try {
    const buffer = readFileSync(
      new URL("./assets/instagram-avcilar-reel-kapak.jpg", import.meta.url),
    );
    const asset = await client.assets.upload("image", buffer, {
      filename: "instagram-avcilar-reel-kapak.jpg",
    });
    return {
      _type: "imageWithAlt",
      asset: { _type: "reference", _ref: asset._id },
      alt: {
        _type: "localeString",
        tr: "Dentaliva Avcılar kliniğinden video kapağı",
        en: "Video cover from Dentaliva Avcılar clinic",
      },
    };
  } catch (err) {
    console.error(`IG kapak yüklenemedi (assets/ dosyası okunamadı mı?): ${err.message}`);
    return null;
  }
}

if (Array.isArray(current?.instagramEmbeds) && current.instagramEmbeds.length > 0 && !FORCE) {
  console.log("instagramEmbeds zaten dolu — EZMEDİM (--force ile ezebilirsin).");
} else {
  const oldIg = (current?.mediaEmbeds ?? []).find(
    (m) => m.platform === "instagram" && typeof m.url === "string",
  );
  if (oldIg) {
    const rawCaption =
      (oldIg.caption && typeof oldIg.caption === "object" && oldIg.caption.tr) || "";
    const item = {
      _type: "instagramEmbedItem",
      _key: "instagram-1",
      url: oldIg.url,
      caption: {
        _type: "localeString",
        tr: rawCaption.replace(/^Örnek — /, "").replace(/\s*\(Instagram\)$/, "") || "Kliniğimizden",
      },
      hidden: false,
    };
    const poster = await coverPoster();
    if (poster) item.poster = poster;
    patches["instagramEmbeds"] = [item];
    console.log(`instagramEmbeds: eski mediaEmbeds'ten taşındı (${oldIg.url}).`);
  } else {
    console.log("Eski mediaEmbeds'te Instagram ögesi yok — instagramEmbeds atlandı.");
  }
}

// 2b) DSN-117: liste zaten doluysa kapağı eksik ögeye kapak eklenir
// (idempotent — hepsi kapkısaysa dokunulmaz; Aaron Studio'dan kapak
// yüklemişse o kapak EZİLMEZ).
if (!patches["instagramEmbeds"]) {
  const probe = await client.fetch(
    `*[_type == "homePage" && _id == $id][0]{ "items": instagramEmbeds[]{ url, "posterRef": poster.asset._ref } }`,
    { id },
  );
  const items = (probe?.items ?? []).slice(0, 6);
  const target = items.findIndex((item) => item && !item.posterRef);
  if (target === -1) {
    console.log("IG kapakları zaten set — poster adımı atlandı.");
  } else {
    const poster = await coverPoster();
    if (poster) {
      patches[`instagramEmbeds[${target}].poster`] = poster;
      console.log(`IG kapak: instagramEmbeds[${target}].poster eklenecek.`);
    }
  }
}

// 3) Limitler — yalnız unset ise (0 bilinçli değerdir, EZİLMEZ).
if (typeof current?.videoEmbedsLimit !== "number") patches["videoEmbedsLimit"] = 3;
if (typeof current?.instagramEmbedsLimit !== "number") patches["instagramEmbedsLimit"] = 1;

// 4) siteCopy anahtarları — yalnız eksikse.
const copy = await copyId();
const currentCopy = await client.fetch(
  `*[_type == "siteCopy" && _id == $id][0]{ "v": sectionHeadings }`,
  { id: copy },
);
const headings = currentCopy?.v ?? {};
for (const [path, value] of Object.entries(COPY)) {
  const key = path.replace("sectionHeadings.", "");
  const existing = headings?.[key];
  const hasValue =
    existing && typeof existing === "object" && Object.values(existing).some(Boolean);
  if (!hasValue) patches[path] = value;
}

const changes = Object.keys(patches).length;
if (changes === 0) {
  console.log("Yapılacak değişiklik yok — zaten seed'li.");
  process.exit(0);
}

for (const [path, value] of Object.entries(patches)) {
  const label = typeof value === "object" ? "(dizi/obje)" : JSON.stringify(value);
  console.log(`  ${path} -> ${label}`);
}

if (!APPLY) {
  console.log(
    `\nDRY RUN — ${changes} alan yazılmadı. Yazmak için: node seed-com-media-separation.mjs --apply`,
  );
  process.exit(0);
}

// Dot-path set (DSN-108 dersi: nested payload derin merge yapmıyor) —
// tek patch iki dokümana YAZAMAZ → iki ayrı commit.
const homePatch = Object.fromEntries(
  Object.entries(patches).filter(([p]) => !p.startsWith("sectionHeadings.")),
);
const copyPatch = Object.fromEntries(
  Object.entries(patches).filter(([p]) => p.startsWith("sectionHeadings.")),
);
if (Object.keys(homePatch).length > 0) await client.patch(id).set(homePatch).commit();
if (Object.keys(copyPatch).length > 0) await client.patch(copy).set(copyPatch).commit();
console.log(`\nAPPLY TAMAM — ${changes} alan yazıldı (homePage: ${id}, siteCopy: ${copy}).`);
