/**
 * dentaliva-deploy-trigger — CRM "Yayına Al" düğmesinin tetikleyicisi (DSN-110).
 *
 * Studio aracı POST {sites, env} + `x-trigger-secret` header ile çağırır;
 * doğrulanınca GitHub repository_dispatch gönderir:
 *   - env=staging → event `deploy-staging` (Deploy Staging workflow'u, otomatik)
 *   - env=prod    → event `deploy-prod`    (Deploy Production workflow'u,
 *                   `production` environment onay kapısı Aaron'da)
 *
 * Secret'lar worker secret'ıdır (repo'ya asla yazılmaz):
 *   - TRIGGER_SECRET: stüdyo bundle'ında da taşınan yetenek anahtarı
 *     (yalnız tetikleme gücü var — veri okuyamaz/yazamaz).
 *   - GITHUB_TOKEN: fine-grained PAT, yalnız bu repo, Contents: Read/Write.
 */

const ALLOWED_SITES = ["com", "eu", "nl"];
const ALLOWED_ENVS = ["staging", "prod"];
const STUDIO_ORIGINS = [
  "https://dentaliva.sanity.studio",
  "https://dentaliva-eu.sanity.studio",
  "https://dentaliva-nl.sanity.studio",
  // Yerel stüdyo testi (sanity dev) — tetikleme gücü TRIGGER_SECRET'e bağlı.
  "http://localhost:3333",
];
const GH_DISPATCH_URL = "https://api.github.com/repos/aaronkisac/dentaliva/dispatches";

/** Uzunluk sızıntısı dışında sabit-zamanlı karşılaştırma (yetenek anahtarı için yeterli). */
function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function baseHeaders(origin) {
  const allow = origin && STUDIO_ORIGINS.includes(origin) ? origin : STUDIO_ORIGINS[0];
  return {
    "Access-Control-Allow-Origin": allow,
    Vary: "Origin",
    "Access-Control-Allow-Headers": "Content-Type, x-trigger-secret",
    "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
    "Content-Type": "application/json",
  };
}

function json(body, status, headers) {
  return new Response(JSON.stringify(body), { status, headers });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin");
    const headers = baseHeaders(origin);

    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });

    if (url.pathname === "/healthz" && request.method === "GET") {
      return json({ ok: true }, 200, headers);
    }

    if (request.method !== "POST" || url.pathname !== "/") {
      return json({ error: "not found" }, 404, headers);
    }

    // Yetenek anahtarı — stüdyo aracı dışında çağıran olmamalı.
    const provided = request.headers.get("x-trigger-secret") ?? "";
    if (
      typeof env.TRIGGER_SECRET !== "string" ||
      env.TRIGGER_SECRET.length === 0 ||
      !safeEqual(provided, env.TRIGGER_SECRET)
    ) {
      return json({ error: "unauthorized" }, 401, headers);
    }

    if (typeof env.GITHUB_TOKEN !== "string" || env.GITHUB_TOKEN.length === 0) {
      // README'deki Aaron adımı tamamlanmamış — net insan-adımı hatası döndür.
      return json(
        { error: "worker GITHUB_TOKEN secret'ı kurulmamış (tools/deploy-trigger/README)" },
        503,
        headers,
      );
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: "invalid json body" }, 400, headers);
    }

    const sites = String(body?.sites ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter((s) => ALLOWED_SITES.includes(s));
    if (sites.length === 0) {
      return json(
        { error: `sites en az birini içermeli: ${ALLOWED_SITES.join(", ")}` },
        400,
        headers,
      );
    }

    const envName = body?.env;
    if (!ALLOWED_ENVS.includes(envName)) {
      return json({ error: `env 'staging' veya 'prod' olmalı` }, 400, headers);
    }
    const eventType = envName === "prod" ? "deploy-prod" : "deploy-staging";

    const gh = await fetch(GH_DISPATCH_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.GITHUB_TOKEN}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "Content-Type": "application/json",
        "User-Agent": "dentaliva-deploy-trigger",
      },
      body: JSON.stringify({
        event_type: eventType,
        client_payload: { sites: sites.join(",") },
      }),
    });

    if (!gh.ok) {
      const detail = await gh.text();
      // PAT kapsamı eksikse (403/404) net insan-adımı ipucu taşı.
      return json(
        {
          error: `github dispatch başarısız (${gh.status})`,
          detail: detail.slice(0, 300),
          hint:
            gh.status === 403 || gh.status === 404
              ? "PAT'in Contents: Read and write izni ve yalnız aaronkisac/dentaliva kapsamı olmalı."
              : undefined,
        },
        502,
        headers,
      );
    }

    return json(
      {
        ok: true,
        env: envName,
        sites,
        runsUrl: "https://github.com/aaronkisac/dentaliva/actions",
      },
      202,
      headers,
    );
  },
};
