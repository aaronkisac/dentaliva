# dentaliva-deploy-trigger

CRM'deki "Yayına Al" düğmesinin tetikleyicisi (DSN-110). Sanity Studio aracı
`POST {sites, env}` + `x-trigger-secret` header ile çağırır; worker GitHub
`repository_dispatch` gönderir (`deploy-staging` / `deploy-prod`).

## Secret'lar (yalnız `wrangler secret put` ile girilir; repo'ya yazılmaz)

| Secret           | İçerik                                                                                         | Kim kurar                                                                                       |
| ---------------- | ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `TRIGGER_SECRET` | Rastgele 32 byte hex — stüdyo bundle'ında da taşınır (yetenek anahtarı; yalnız tetikleme gücü) | Agent (untracked dosyadan stdin ile)                                                            |
| `GITHUB_TOKEN`   | Fine-grained PAT — yalnız `aaronkisac/dentaliva`, **Contents: Read and write**                 | Aaron (kendi terminalinde `wrangler secret put GITHUB_TOKEN`, PAT'i isteme satırına yapıştırır) |

## Deploy

```bash
pnpm --filter @dentaliva/web exec wrangler deploy --config ../../tools/deploy-trigger/wrangler.jsonc
```

CORS yalnız üç stüdyo origin'i + `http://localhost:3333` (yerel stüdyo testi) kabul eder.
