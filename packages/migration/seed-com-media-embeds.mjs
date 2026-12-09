#!/usr/bin/env node
/**
 * DSN-111 — com ana sayfa medya gömüleri tohumu.
 *
 * seed-com-hero-carousel deseni: PATCH-never-replace, dry-run default
 * (--apply ile yazar), idempotent (mediaEmbeds zaten doluysa EZMEZ —
 * ezmek için --force şart; Aaron'ın Studio'dan yaptığı düzenlemeler korunur).
 *
 * Dokunulanlar:
 *  - mediaEmbeds (2 örnek öge — "Örnek —" önekli, Aaron Studio'dan
 *    gerçeklerle değiştirir/siler):
 *      1. YouTube: F2g3O3Ur6HA  (kliniğin gerçek hasta videosu)
 *      2. Instagram: reel DHdvjipK0-G (kliniğin gerçek Avcılar reels'i)
 *  - siteCopy.sectionHeadings.mediaEmbedsEyebrow / mediaEmbedsHeading
 *    (yalnız eksikse — mevcut değeri EZMEZ)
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

const ITEMS = [
  {
    _type: "mediaEmbed",
    _key: "media-1",
    platform: "youtube",
    url: "https://www.youtube.com/watch?v=F2g3O3Ur6HA",
    caption: {
      _type: "localeString",
      tr: "Örnek — Hasta videosu (YouTube)",
      en: "Example — Patient video (YouTube)",
    },
    hidden: false,
  },
  {
    _type: "mediaEmbed",
    _key: "media-2",
    platform: "instagram",
    url: "https://www.instagram.com/reel/DHdvjipK0-G",
    caption: {
      _type: "localeString",
      tr: "Örnek — Avcılar kliniğimiz (Instagram)",
      en: "Example — Our Avcılar clinic (Instagram)",
    },
    hidden: false,
  },
];

const COPY = {
  "sectionHeadings.mediaEmbedsEyebrow": { tr: "Medya", en: "Media" },
  "sectionHeadings.mediaEmbedsHeading": {
    tr: "Bizi tanıyın: videolar ve Instagram",
    en: "Get to know us: videos and Instagram",
  },
};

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

// siteCopy singleton'u — com'da published (DSN-108 dots-set dersi: dot-path set).
async function copyId() {
  const doc = await client.fetch(`*[_type == "siteCopy"][0]{_id}`);
  if (!doc) {
    console.error("siteCopy dokümanı bulunamadı.");
    process.exit(1);
  }
  return doc._id;
}

const patches = {};

const id = await homeId();
const current = await client.fetch(`*[_type == "homePage" && _id == $id][0]{mediaEmbeds}`, { id });
if (Array.isArray(current?.mediaEmbeds) && current.mediaEmbeds.length > 0 && !FORCE) {
  console.log("mediaEmbeds zaten dolu — EZMEDİM (--force ile ezebilirsin).");
} else {
  patches["mediaEmbeds"] = ITEMS;
}

const copy = await copyId();
const currentCopy = await client.fetch(
  `*[_type == "siteCopy" && _id == $id][0]{ "eyebrow": sectionHeadings.mediaEmbedsEyebrow, "heading": sectionHeadings.mediaEmbedsHeading }`,
  { id: copy },
);
if (!currentCopy?.eyebrow)
  patches["sectionHeadings.mediaEmbedsEyebrow"] = COPY["sectionHeadings.mediaEmbedsEyebrow"];
if (!currentCopy?.heading)
  patches["sectionHeadings.mediaEmbedsHeading"] = COPY["sectionHeadings.mediaEmbedsHeading"];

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
    `\nDRY RUN — ${changes} alan yazılmadı. Yazmak için: node seed-com-media-embeds.mjs --apply`,
  );
  process.exit(0);
}

// Dot-path set (DSN-108 dersi: nested payload derin merge yapmıyor) —
// homePage alanları düz anahtar, siteCopy dot-path; tek patch iki dokümana
// YAZAMAZ → iki ayrı commit.
const homePatch = Object.fromEntries(
  Object.entries(patches).filter(([p]) => !p.startsWith("sectionHeadings.")),
);
const copyPatch = Object.fromEntries(
  Object.entries(patches).filter(([p]) => p.startsWith("sectionHeadings.")),
);
if (Object.keys(homePatch).length > 0) await client.patch(id).set(homePatch).commit();
if (Object.keys(copyPatch).length > 0) await client.patch(copy).set(copyPatch).commit();
console.log(`\nAPPLY TAMAM — ${changes} alan yazıldı (homePage: ${id}, siteCopy: ${copy}).`);
