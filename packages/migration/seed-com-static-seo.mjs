#!/usr/bin/env node
/**
 * DSN-113 — com statik sayfa SEO metası tohumu.
 *
 * seed-com-media-embeds deseni: dot-path PATCH, dry-run default (--apply ile
 * yazar), idempotent (dolu çift EZİLMEZ — Aaron'ın Studio'dan girdiği
 * değerler korunur).
 *
 * Dokunulanlar:
 *  - siteCopy.seo (8 statik/liste sayfası title+description çifti): mevcut
 *    page-strings TR fallback metinleriyle doldurulur — meta çıktısı
 *    BAYT-AYNI kalır, ama artık CRM'den düzenlenebilir. Boş çiftler girilir,
 *    dolu çiftlere dokunulmaz.
 *  - homePage.seo.metaTitle / metaDescription (yalnız eksikse): anasayfa
 *    meta'sı da CRM'e taşınır.
 *
 * Dokunulmaz: legalPage.seo (yasal başlık zaten dokümandan geliyor — Aaron
 * isterse Studio'dan girer), eu/nl dataset'leri (kendi siteCopy'lerine aynı
 * script'i kendi dilleriyle koşabilir).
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
const PROJECT_ID = process.env.MIGRATION_PROJECT_ID ?? "86x2hbzv";
const DATASET = process.env.MIGRATION_DATASET ?? "production";
const API_VERSION = "2024-10-01";

/** [title.tr, description.tr, title.en, description.en] — page-strings ile aynı. */
const PAGES = {
  about: ["Hakkımızda", "Dentaliva hakkında", "About Us", "About Dentaliva"],
  services: ["Tedavilerimiz", "Dentaliva tedavileri", "Our Treatments", "Dentaliva treatments"],
  doctors: ["Hekimlerimiz", "Dentaliva hekim kadrosu", "Our Doctors", "Dentaliva medical team"],
  branches: ["Şubelerimiz", "Dentaliva şubeleri", "Our Clinics", "Dentaliva clinics"],
  contact: ["İletişim", "Dentaliva iletişim bilgileri", "Contact", "Dentaliva contact information"],
  gallery: [
    "Fotoğraf Galerisi",
    "Dentaliva fotoğraf galerisi",
    "Photo Gallery",
    "Dentaliva photo gallery",
  ],
  blog: [
    "Blog",
    "Dentaliva blog — diş sağlığı yazıları",
    "Blog",
    "Dentaliva blog — dental health articles",
  ],
  events: [
    "Etkinlikler",
    "Dentaliva etkinlikleri — şehir buluşmaları ve kongre katılımları",
    "Events",
    "Dentaliva events — city meetups and congress attendance",
  ],
};

const HOME = {
  metaTitle: "Dentaliva Diş Kliniği | İstanbul",
  metaDescription:
    "İstanbul Avcılar, Başakşehir ve Altunizade şubeleriyle implant, ortodonti ve estetik diş hekimliği",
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
    console.error("homePage dokümanı bulunamadı — önce DSN-84 seed'i koşmalı.");
    process.exit(1);
  }
  console.log(
    `UYARI: published homePage kullanılıyor (${published._id}) — com'da draft beklenirdi.`,
  );
  return published._id;
}

// siteCopy singleton'u — com'da published (DSN-111 copyId deseni).
async function copyId() {
  const doc = await client.fetch(`*[_type == "siteCopy"][0]{_id}`);
  if (!doc) {
    console.error("siteCopy dokümanı bulunamadı.");
    process.exit(1);
  }
  return doc._id;
}

// 1) siteCopy.seo — dolu çiftleri atla, boşları dot-path ile gir.
const copy = await copyId();
const projection = Object.fromEntries(
  Object.entries(PAGES).map(([key]) => [
    key,
    `{ "title": seo.${key}.title, "description": seo.${key}.description }`,
  ]),
);
const current = await client.fetch(
  `*[_type == "siteCopy" && _id == $id][0]{ ${Object.entries(projection)
    .map(([key, expr]) => `"${key}": ${expr}`)
    .join(", ")} }`,
  { id: copy },
);

const patches = {};
let skipped = 0;
for (const [key, [trTitle, trDesc, enTitle, enDesc]] of Object.entries(PAGES)) {
  const existing = current?.[key];
  if (existing?.title?.tr || existing?.description?.tr) {
    skipped += 1;
    continue;
  }
  patches[`seo.${key}.title`] = { _type: "localeString", tr: trTitle, en: enTitle };
  patches[`seo.${key}.description`] = { _type: "localeString", tr: trDesc, en: enDesc };
}

console.log(
  APPLY ? "— siteCopy seo çiftleri —" : `DRY RUN (yazmak için --apply): siteCopy seo çiftleri`,
);
for (const [path, value] of Object.entries(patches))
  console.log(`  ${path} = ${JSON.stringify(value.tr ?? value)}`);
if (skipped > 0) console.log(`  (dolu — ezilmedi: ${skipped} sayfa)`);

if (APPLY && Object.keys(patches).length > 0) {
  await client.patch(copy).set(patches).commit();
  console.log(`siteCopy (${copy}) güncellendi.`);
}

// 2) homePage.seo — yalnız eksikse.
const id = await homeId();
const home = await client.fetch(
  `*[_type == "homePage" && _id == $id][0]{ "mt": seo.metaTitle, "md": seo.metaDescription }`,
  { id },
);
const homePatches = {};
if (!home?.mt) homePatches["seo.metaTitle"] = HOME.metaTitle;
if (!home?.md) homePatches["seo.metaDescription"] = HOME.metaDescription;

console.log(APPLY ? "— homePage seo —" : "DRY RUN: homePage seo");
for (const [path, value] of Object.entries(homePatches)) console.log(`  ${path} = ${value}`);
if (Object.keys(homePatches).length === 0) console.log("  (dolu — ezilmedi)");

if (APPLY && Object.keys(homePatches).length > 0) {
  await client.patch(id).set(homePatches).commit();
  console.log(`homePage (${id}) güncellendi.`);
}

if (!APPLY)
  console.log(
    "\nDRY RUN bitti — yazmak için: node packages/migration/seed-com-static-seo.mjs --apply",
  );
