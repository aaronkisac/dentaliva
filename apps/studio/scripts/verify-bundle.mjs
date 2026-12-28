// DSN-115 — deploy sonrası "Yayına Al" doğrulaması. Araç env-gated: env'siz
// build/deploy yeşil görünür ama CRM'de araç yok olur (sessiz kayıp — 2026-12-28
// olayı). Bu script dist/static chunk'larında araç marker'larını arar; bulamazsa
// non-zero çıkar. deploy.mjs her başarılı deploy sonrası bunu çağırır.
import { readdir, readFile } from "node:fs/promises";
import process from "node:process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const staticDir = path.resolve(here, "..", "dist", "static");
// Araç kayıtlıyken bundle'a giren iki marker: aracın etiketi ("Yayına Al")
// ve trigger worker URL'i (deploy-trigger). env yoksa kod tree-shaken olur
// ve ikisi de bundle'da bulunmaz.
const MARKER = /Yayına Al|deploy-trigger/;

async function* jsFiles(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* jsFiles(full);
    else if (entry.name.endsWith(".js")) yield full;
  }
}

let hits = 0;
try {
  for await (const file of jsFiles(staticDir)) {
    const body = await readFile(file, "utf8");
    if (MARKER.test(body)) hits += 1;
  }
} catch {
  console.error(`hata: ${staticDir} okunamadı — önce bir build/deploy koşmalı.`);
  process.exit(1);
}

if (hits === 0) {
  console.error(
    "HATA: 'Yayına Al' aracı build edilmiş bundle'da YOK — deploy env'siz koşmuş olabilir. " +
      "Studio redeploy'u YALNIZ 'pnpm --filter @dentaliva/studio deploy:com|eu|nl' " +
      "(scripts/deploy.mjs) ile yap; çıplak 'sanity deploy' aracı sessizce düşürür.",
  );
  process.exit(1);
}

console.log(`ok: 'Yayına Al' aracı bundle'da (${hits} chunk marker taşıyor).`);
