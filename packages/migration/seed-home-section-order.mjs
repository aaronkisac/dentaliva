#!/usr/bin/env node
/**
 * DSN-120 — homePage.sectionsOrder'ı sürükle-bırak listesine geçiş tohumu.
 *
 * Alan obje üyeli (homeSectionOrderItem {id}) oldu; initialValue yalnız YENİ
 * dokümanlara uygulanır — mevcut com/eu/nl homePage dokümanlarında alan
 * boş/null'dur (DSN-114 canlı kanıtı) ve Aaron açtığında boş liste görürdü.
 * Bu script üç sitenin homePage dokümanına KENDİ site config sırasını
 * (DSN-84 funnel: 16 bölüm, üç sitede birebir) yazar — site çıktısı
 * DEĞİŞMEZ (orderedHomeSections aynı sırayı üretir), yalnız CRM'de liste
 * materialize olur ve Aaron sürüklemeye başlayabilir.
 *
 * enrich-* ailesi deseni: dry-run default (--apply ile yazar), idempotent
 * (obje-üyeli doluysa no-op — Aaron'ın sürükleme düzenlemeleri korunur),
 * PATCH-never-replace. Legacy STRING-üyeli veri (checkbox dönemi) funnel
 * sırasıyla obje-verisine çevrilir — com'un string listesi hero/trustStrip
 * yoktu ve canlı com ana sayfası hero EN ALTTA basıyordu (DSN-120 regresyon
 * onarımı; eski sıra çıktıya yazılır). drafts.homePage varsa draft'a yazılır
 * (stüdyo + build draft'ı okur; DSN-84 deseni), yoksa published dokümana.
 *
 * Kullanım: node packages/migration/seed-home-section-order.mjs [--apply]
 */
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { createRequire } from "node:module";

const require = createRequire(new URL("../../apps/web/package.json", import.meta.url));
const { createClient } = require("@sanity/client");

const APPLY = process.argv.includes("--apply");
const API_VERSION = "2024-10-01";

// Üç sitenin sections.home sırası (apps/web/sites/{com,eu,nl}.ts — DSN-84
// funnel sırası, üç sitede birebir). Kod kaynakları TS olduğundan buraya
// kopyalandı; değişirse script çıktısıyla karşılaştırın.
const FUNNEL_ORDER = [
  "hero",
  "trustStrip",
  "treatmentPaths",
  "onceSonra",
  "videoTestimonials",
  "reviewForm",
  "howItWorks",
  "decisionModules",
  "travelStay",
  "aftercare",
  "reviews",
  "mediaEmbeds",
  "clinics",
  "doctors",
  "cta",
  "faq",
];

const SITES = [
  { id: "com", projectId: "86x2hbzv" },
  { id: "eu", projectId: "84n9qnfg" },
  { id: "nl", projectId: "x8kdvsh2" },
];

function readToken() {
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

const token = readToken();

async function resolveHomePage(client) {
  // Draft önce: stüdyo düzenlemesi ve build draft'ı okur (DSN-84 deseni).
  const draft = await client.fetch(
    '*[_type == "homePage" && _id == "drafts.homePage"][0]{_id, sectionsOrder}',
  );
  if (draft) return draft;
  return client.fetch('*[_type == "homePage"][0]{_id, sectionsOrder}');
}

function isFilled(value) {
  return Array.isArray(value) && value.length > 0;
}

function isLegacyStrings(value) {
  return isFilled(value) && value.every((item) => typeof item === "string");
}

let touched = 0;
for (const site of SITES) {
  const client = createClient({
    projectId: site.projectId,
    dataset: "production",
    apiVersion: API_VERSION,
    token,
    useCdn: false,
  });

  const doc = await resolveHomePage(client);
  if (!doc) {
    console.log(`[${site.id}] homePage dokümanı yok — atlandı.`);
    continue;
  }

  if (isFilled(doc.sectionsOrder) && !isLegacyStrings(doc.sectionsOrder)) {
    console.log(
      `[${site.id}] ${doc._id}: sectionsOrder obje-üyeli dolu — no-op (Aaron düzenlemesi korunur).`,
    );
    continue;
  }

  const items = FUNNEL_ORDER.map((id) => ({ _type: "homeSectionOrderItem", id }));
  if (isLegacyStrings(doc.sectionsOrder)) {
    // DSN-120 canlı regresyon onarımı: com'un checkbox döneminden kalan
    // string listesi hero/trustStrip'sizdi (17 id; quickServices/about/
    // gallery com config'inde olmadığından ölü id'lerdi) → DSN-114'ün
    // "eksikler sona eklenir" kuralıyla canlı com ana sayfası hero EN
    // ALTTA basıyordu. Legacy string veri funnel sırasıyla obje-verisine
    // çevrilir (eski sıra çıktıya yazılır — denetim için).
    console.log(
      `[${site.id}] ${doc._id}: LEGACY string sıra funnel sırasına çevrilecek. Eski: ${doc.sectionsOrder.join(", ")}`,
    );
  } else {
    console.log(
      `[${site.id}] ${doc._id}: ${items.length} bölüm yazılacak → ${FUNNEL_ORDER.join(", ")}`,
    );
  }
  if (!APPLY) continue;

  await client
    .patch(doc._id, { set: { sectionsOrder: items } })
    .commit({ autoGenerateArrayKeys: true });
  touched += 1;
  console.log(`[${site.id}] yazıldı ✓`);
}

console.log(
  APPLY ? `Tamam — ${touched} doküman güncellendi.` : "Dry-run — yazmak için --apply ekleyin.",
);
