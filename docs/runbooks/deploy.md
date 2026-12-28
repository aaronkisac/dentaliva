# Runbook: Deploys — production, staging, domain (DEP-1)

First deploy and ongoing deploys of the site to Cloudflare Workers with static
assets. The Workers config lives in `apps/web/wrangler.jsonc`:

- **Root config = production** → Worker `dentaliva-com`, `MOCK_EXTERNAL=0`
  (real Turnstile + Resend), rate-limit namespace `1001`.
- **`env.staging`** → Worker `dentaliva-com-staging`, `MOCK_EXTERNAL=1` (can
  never send real mail), rate-limit namespace `1002`.

One-time prerequisite (account owner, browser OAuth):

```bash
cd apps/web
npx wrangler login        # opens the browser; log in with the Cloudflare account
npx wrangler whoami       # must list the account
```

First deploy on a **new** account also needs a workers.dev subdomain
(dashboard: the deploy error links the onboarding page, or via API:
`PUT /accounts/{id}/workers/subdomain {"subdomain":"<name>"}`). Recorded for
dentaliva 2026-09-27: subdomain **`dentaliva.workers.dev`** →
`dentaliva-com.dentaliva.workers.dev` (prod) and
`dentaliva-com-staging.dentaliva.workers.dev` (staging).

## 1. Staging (5 min)

**CRM "Yayına Al" aracı (DSN-110, Aaron self-service):** Sanity Studio'daki
**Yayına Al** sekmesinden site seçimi + staging/prod ile deploy tetiklenir.
Akış: Studio aracı → `dentaliva-deploy-trigger` worker'ı (secret doğrulamalı)
→ GitHub `repository_dispatch` → `deploy-staging.yml` (otomatik) veya
`deploy-prod.yml` (`production` environment'ta Aaron onayı gerekir — prod
deploy'lar artık ajana muhatak olmayı gerektirmez).

Worker secret'ları: `TRIGGER_SECRET` (yetenek anahtarı — stüdyo bundle'ında
taşınır) + `GITHUB_TOKEN` (fine-grained PAT, yalnız bu repo, Contents: RW).
Studio tarafı env: `apps/studio/.env.deploy-trigger` (untracked:
`TRIGGER_URL`/`TRIGGER_SECRET`) — `pnpm --filter @dentaliva/studio
deploy:com|eu|nl` bunu okur; env yoksa araç stüdyoda görünmez.

**Otomatik (DSN-99, varsayılan yol):** `main` dalına her merge/push üç
staging'i paralel deploy eder (`.github/workflows/deploy-staging.yml` — com /
eu / nl matrix, her site kendi SANITY_READ_TOKEN secret'ıyla). Secret'lar
hazır; tek gereksinim `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID` repo
secret'ları (DEP-4 dashboard adımı — eksikken workflow yeşilce SKIP eder).
Secret sonrası elle deploy gerekmez; `gh workflow run deploy-staging.yml`
ile de anında tetiklenebilir. Prod bu workflow'a dahil DEĞİLDİR (onaylı
manuel bölüm 2).

Elle deploy (acil durum / tek site):

```bash
pnpm --filter @dentaliva/web deploy:staging
# → https://dentaliva-com-staging.<account-subdomain>.workers.dev
```

`deploy:staging` routes through `build-site.mjs --site com --with-v1-archive`:
it reads the **production** dataset (the per-site staging datasets are empty —
the staging worker serves a production-dataset build with `MOCK_EXTERNAL=1`)
and attaches the frozen `/homepage-v1` page archive. The archive is
**staging-only by decision (DSN-88)**: never add `--with-v1-archive` to a
production build; `deploy:prod` does not carry it.

Lock the URL behind Cloudflare Access (dashboard, one-time):

1. Zero Trust → **Access → Applications → Add an application → Self-hosted**.
2. Application domain: `dentaliva-com-staging.<account-subdomain>.workers.dev`.
3. Policy: **Allow** → Emails → the operator's address (One-time PIN).
4. Open the staging URL: the Access login must appear before any content.

Staging runs with `MOCK_EXTERNAL=1`, so form submissions are validated but no
real mail leaves the Worker — safe to share for review.

## 2. Production (10 min)

Secrets **before** the first deploy, so `/api/callback` is functional the
moment the site is reachable (all four are Worker secrets, none in git):

```bash
cd apps/web
npx wrangler secret put TURNSTILE_SECRET   # Turnstile widget secret key
npx wrangler secret put RESEND_API_KEY     # Resend sending key
npx wrangler secret put NOTIFY_EMAIL       # info@dentaliva.com
npx wrangler secret put MAIL_FROM          # "Dentaliva <mail.dentaliva.com>" — after the Resend domain is verified
pnpm --filter @dentaliva/web deploy:prod
# → https://dentaliva-com.<account-subdomain>.workers.dev
```

`deploy:prod` / `deploy:staging` always build first (`next build` → static
export → generated `_headers`/`_redirects` ship with the deploy).

The public Turnstile **site key** goes into `apps/web/.env` /
`.env.example` (`NEXT_PUBLIC_TURNSTILE_SITE_KEY`) and needs a rebuild.

## 3. Custom domains (5 min + propagation)

Requires the `dentaliva.com` zone on Cloudflare nameservers (ARCHITECTURE.md
Risk #1 — registrar-side change, the one step outside this repo).

1. Dashboard → Workers & Pages → `dentaliva-com` → **Settings → Domains &
   Routes → Add → Custom domain**: `dentaliva.com`, then `www.dentaliva.com`
   (Cloudflare creates the DNS records; keep one canonical — redirect `www`
   to apex).
2. Verify: `curl -sI https://dentaliva.com` → `200`, HSTS + per-route CSP
   present; a legacy blog URL from `_redirects` returns `301`.

## Verification

- [x] Staging URL serves the site; `/api/callback` answers validation errors
      (mock mode — no mail). _Access lock still pending — see below._
- [x] Production workers.dev URL serves the site with HSTS + per-route CSP
      (verified 2026-09-27); a legacy blog URL from `_redirects` returns `301`.
- [x] `/api/callback` behaves: staging `200 {ok:true}` in mock mode;
      production answers `400 Doğrulama başarısız` until `TURNSTILE_SECRET`
      is set (fail-loud, by design).
- [ ] Rate-limit binding: deployed (5 req/60s) but **permissive by design** —
      Cloudflare's Workers rate limiting is eventually consistent and
      per-isolate, so short bursts can exceed the limit. Treat it as abuse
      shaping, not a hard quota; Turnstile is the real bot gate.

## Related (separate issues, need the same login)

- **DEP-3** — Workers → `dentaliva-com` → Settings → **Deploy Hooks**: create
  `sanity-publish`, paste the URL into a Sanity manage webhook (create/update/
  delete, all docs). Rebuild budget ~2–3 min (ADR-003).
- **DEP-4** — Cloudflare API token (Workers deploy permission) as repo secret
  `CLOUDFLARE_API_TOKEN`, then wire PR previews / main→production.
- **DEP-5** — enable Cloudflare Web Analytics on the zone/Worker.

> Template use (`docs/runbooks/new-site.md`): these names are per-site values
> in `apps/web/wrangler.jsonc` (`name`, Access domain, deploy hooks) — repeat
> steps 1–3 for each new client.

## 3b. Studio hostnames (canonical — one per domain)

A Sanity project can hold MULTIPLE deployed studio hostnames; redeploying
with a different `--url` silently creates a new one (com ended up with two:
`dentaliva.sanity.studio` + the older `dentaliva-com.sanity.studio`). Pin
the canonical hosts and always pass `--url`:

- **dentaliva (com)** → `https://dentaliva.sanity.studio`
- **dentaliva-eu** → `https://dentaliva-eu.sanity.studio`
- **dentaliva-nl** → `https://dentaliva-nl.sanity.studio`

Redeploy ONLY through the wrapper (DSN-115 policy, #449 — the "Yayına Al"
tool is env-gated and a bare `sanity deploy` silently drops it from the
deployed studio; this killed the tool on 2026-12-09 and 2026-12-28):

```bash
pnpm --filter @dentaliva/studio deploy:com   # com (TR)
pnpm --filter @dentaliva/studio deploy:eu    # eu (EN, project 84n9qnfg)
pnpm --filter @dentaliva/studio deploy:nl    # nl (NL, project x8kdvsh2)
```

The wrapper (`apps/studio/scripts/deploy.mjs`) sets the per-site
`SANITY_STUDIO_PROJECT_ID/_DEFAULT_LOCALE` env (com's values come from
`apps/studio/.env`), injects the deploy-trigger env from
`apps/studio/.env.deploy-trigger`, and after upload runs
`verify-bundle.mjs` — non-zero when the "Yayına Al" marker is missing from
the built bundle. That env file is untracked and exists ONLY in the main
checkout: never run studio deploys from a worktree (DSN-82 pattern applies —
copy env files first, or better, deploy from main).

The stale duplicate (`dentaliva-com.sanity.studio`) was removed via
`npx sanity undeploy <appId> -y` (2026-10-18). To find an app's id, deploy
to its url once — the result prints `deployment.appId`; there is no list
API (the v2024-08-01 `projects/<id>/user-applications` endpoint works for
verification — app record `title` is null, the manage list shows the
deployment manifest's workspace title instead).

The manage label is the config `title`, so it must stay locale-tagged:
`Dentaliva Studio (TR|EN|NL)` derives from `studioLocale` (#306). A config
title change + redeploy per canonical host refreshes all three labels; the
`--title` flag only applies when a host is first registered.

## 4. Second instance: dentaliva.eu (INT milestone 12)

Same codebase, second site — ADR-002/004 delivered end to end (2026-10-18):

- **Site config**: `apps/web/sites/eu.ts` (projectId `84n9qnfg`, domain
  `www.dentaliva.eu`, en locale, `/services`-style segments).
- **Workers**: `wrangler.eu.jsonc` → `dentaliva-eu` (prod, namespaces 1003)
  and `dentaliva-eu-staging` (mock mode, namespace 1004), `LOCALE=en`,
  `NOTIFY_FALLBACK=info@dentaliva.eu`.
- **Build**: `node scripts/build-site.mjs --site eu` sets the
  full site-scoped env from the registry; tokens are per-project
  (`SANITY_READ_TOKEN_EU` — anonymous v1 reads omit documents, so real
  content builds need the token). **Staging builds read the PRODUCTION
  dataset** (DSN-77/84/88 pattern — `--env staging` on the build step reads
  the eu STAGING dataset, which is stale; only wrangler gets `--env staging`).
- **Deploy**:
  ```bash
  pnpm --filter @dentaliva/web deploy:eu:staging   # dentaliva-eu-staging
  pnpm --filter @dentaliva/web deploy:eu:prod      # dentaliva-eu (needs secrets)
  ```
- **Recorded 2026-10-18**: staging live at
  `https://dentaliva-eu-staging.dentaliva.workers.dev` — 11 page types 200,
  TR segments 404 (prune), legacy `/dental-implant/` → 301
  `/services/dental-implant` (105 CMS redirect rules served from
  `out/_redirects`), HSTS + per-route CSP verified.
- **Secrets still pending (account owner)**: `TURNSTILE_SECRET`,
  `RESEND_API_KEY`, `NOTIFY_EMAIL`, `MAIL_FROM` for `dentaliva-eu` (+ staging
  mocks fine without), `SANITY_READ_TOKEN_EU` repo secret, Resend domain
  verify for `dentaliva.eu`, Turnstile widget for the eu domain, DNS →
  Cloudflare nameservers + custom domains.
- **Studio**: `https://dentaliva-eu.sanity.studio` (built with
  `SANITY_STUDIO_DEFAULT_LOCALE=en` → en-required, tr-optional fields).

## 5. Third instance: dentaliva.nl (milestone 13)

Identical playbook to §4, recorded 2026-10-18:

- **Site config**: `apps/web/sites/nl.ts` (projectId `x8kdvsh2`, domain
  `www.dentaliva.nl`, nl locale, Dutch segments `/behandelingen`,
  `/onze-tandartsen`, `/onze-filialen`, `/over-ons`, `/fotogalerij`,
  `/privacybeleid`; blog OFF — the source has none).
- **Locale**: the machinery now speaks tr/en/nl (`{tr,en,nl}` localized
  shape; nl fallback nl→en→tr). Every new site MUST touch: `sites/<id>.ts`,
  `src/i18n.ts` fold, `src/ui-strings.ts` + `src/page-strings.ts` tables +
  folds, form/worker message packs, `worker/index.ts` fold — missing the
  i18n fold renders all CMS text empty (NL-3 lesson).
- **Workers**: `wrangler.nl.jsonc` → `dentaliva-nl` (+ `-staging`),
  namespaces 1005/1006, `LOCALE=nl`, `NOTIFY_FALLBACK=info@dentaliva.nl`.
- **Deploy**: `pnpm --filter @dentaliva/web deploy:nl:staging` /
  `deploy:nl:prod`; CI matrix `SITES [eu, nl]`.
- **Recorded**: staging live at
  `https://dentaliva-nl-staging.dentaliva.workers.dev` — 11 page types 200
  (cache-bust on first verification: the edge caches the pre-content 404s),
  tr/en segments + /blog 404, Dutch hero/team/gallery in HTML, 86 redirects.
- **Studio**: `https://dentaliva-nl.sanity.studio` (nl-required fields).
- **Secrets pending (account owner)**: `SANITY_READ_TOKEN_NL`, Resend
  dentaliva.nl domain + key, Turnstile nl widget, DNS → Cloudflare NS,
  deploy hooks + Sanity webhook.
