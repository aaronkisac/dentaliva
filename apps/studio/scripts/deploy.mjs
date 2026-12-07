// DSN-110 — Studio deploy çalıştırıcısı: site bazlı env + deploy-trigger
// env'lerini birleştirip `sanity deploy`'ı passthrough stdio ile koşturur.
//
// .env.deploy-trigger (apps/studio altında, UNTRACKED — .gitignore .env.*
// zaten kapsıyor):
//   TRIGGER_URL=https://dentaliva-deploy-trigger.<hesap>.workers.dev
//   TRIGGER_SECRET=<32 byte hex>
//
// Kullanım: node scripts/deploy.mjs com|eu|nl
import { readFile } from "node:fs/promises";
import { spawn } from "node:child_process";
import process from "node:process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const studioRoot = path.resolve(here, "..");

const SITES = {
  com: { url: "dentaliva", env: {} },
  eu: {
    url: "dentaliva-eu",
    env: { SANITY_STUDIO_PROJECT_ID: "84n9qnfg", SANITY_STUDIO_DEFAULT_LOCALE: "en" },
  },
  nl: {
    url: "dentaliva-nl",
    env: { SANITY_STUDIO_PROJECT_ID: "x8kdvsh2", SANITY_STUDIO_DEFAULT_LOCALE: "nl" },
  },
};

const site = process.argv[2];
const target = SITES[site];
if (!target) {
  console.error(`kullanım: node scripts/deploy.mjs ${Object.keys(SITES).join("|")}`);
  process.exit(1);
}

let triggerEnv = {};
try {
  const raw = await readFile(path.join(studioRoot, ".env.deploy-trigger"), "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const m = line.match(/^(TRIGGER_URL|TRIGGER_SECRET)=(.*)$/);
    if (m) triggerEnv[m[1]] = m[2].trim();
  }
} catch {
  console.error("uyarı: .env.deploy-trigger yok — 'Yayına Al' aracı bu stüdyoda görünmeyecek.");
}

const child = spawn("pnpm", ["exec", "sanity", "deploy", "--url", target.url], {
  cwd: studioRoot,
  stdio: "inherit",
  shell: process.platform === "win32",
  env: {
    ...process.env,
    ...target.env,
    SANITY_STUDIO_DEPLOY_TRIGGER_URL: triggerEnv.TRIGGER_URL ?? "",
    SANITY_STUDIO_DEPLOY_TRIGGER_SECRET: triggerEnv.TRIGGER_SECRET ?? "",
  },
});
child.on("exit", (code) => process.exit(code ?? 1));
