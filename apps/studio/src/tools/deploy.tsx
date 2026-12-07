/**
 * DSN-110 — "Yayına Al" aracı: CRM'den site deploy tetikleme.
 *
 * SANITY_STUDIO_DEPLOY_TRIGGER_URL + _SECRET env'leri TANIMLI DEĞİLSE araç
 * hiç kaydolmaz (sanity.config.ts) — env'siz stüdyo build'leri (CI, yerel
 * temiz dev) etkilenmez. Değerler deploy anında .env.deploy-trigger'dan
 * (untracked) verilir; repo'ya asla yazılmaz. Env okuma bilinçli olarak
 * sanity.config.ts'tedir (stüdyo tsconfig'inde @types/node yok — bu dosyada
 * `process` çözümlenmez; DSN-102c dersi).
 *
 * Akış: POST dentaliva-deploy-trigger worker'ı → GitHub repository_dispatch
 * (deploy-staging otomatik | deploy-prod `production` environment onay
 * kapılı) → çalıştırma durumu PUBLIC GitHub API'den (anonim) poll edilir.
 */
import * as SanityUI from "@sanity/ui";
import { type Tool } from "sanity";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ChangeEvent, ComponentType, ReactNode } from "react";

// ⚠ TİP ÇÖKÜLMESİ GEÇİCİ ÇARE (DSN-110): stüdyo tsconfig'i (@types/node'suz,
// skipLibCheck) altında @sanity/ui 4.2.3'ün ResponsiveProp tip zinciri bu
// dosyada `space`/`size` prop'larını `undefined`-a çözümlüyor (TS2322;
// çökme dosya-bağımlı — birebir kopyalar farklı derleniyor). Bileşenler
// çalışma zamanında kusursuz; tipler burada minimuma sabitleniyor.
// Kök neden çözülünce (TS/@sanity/ui yükseltmesi) bu blok kaldırılır.
type UICmp<P> = ComponentType<P & { children?: ReactNode }>;
const Stack = SanityUI.Stack as unknown as UICmp<{ space?: number }>;
const Text = SanityUI.Text as unknown as UICmp<{
  size?: number;
  weight?: "semibold" | "regular";
  muted?: boolean;
}>;
const Card = SanityUI.Card as unknown as UICmp<{
  padding?: number;
  radius?: number;
  tone?: "critical" | "transparent";
  border?: boolean;
}>;
const Button = SanityUI.Button as unknown as UICmp<{
  tone?: "positive" | "primary";
  text?: string;
  icon?: ComponentType;
  disabled?: boolean;
  onClick?: () => void;
}>;
const Checkbox = SanityUI.Checkbox as unknown as UICmp<{
  checked: boolean;
  onChange: (e: ChangeEvent<HTMLInputElement>) => void;
  label?: string;
}>;
const Radio = SanityUI.Radio as unknown as UICmp<{
  checked: boolean;
  onChange?: () => void;
  name?: string;
  label?: string;
}>;
const Flex = SanityUI.Flex as unknown as UICmp<{ align?: "center"; gap?: number }>;
const Spinner: ComponentType = SanityUI.Spinner;

const GH_RUNS_API = "https://api.github.com/repos/aaronkisac/dentaliva/actions/runs";
const POLL_MS = 5000;

const SITES = [
  { id: "com", label: "Dentaliva TR" },
  { id: "eu", label: "Dentaliva EU" },
  { id: "nl", label: "Dentaliva NL" },
] as const;

type SiteId = (typeof SITES)[number]["id"];
type EnvName = "staging" | "prod";
type Phase = "idle" | "dispatching" | "waiting" | "running" | "success" | "failure" | "error";

const PHASE_TEXT: Record<Phase, string> = {
  idle: "",
  dispatching: "Tetikleniyor…",
  waiting: "GitHub'da çalıştırma bekleniyor…",
  running: "Deploy çalışıyor…",
  success: "Deploy tamamlandı ✓",
  failure: "Deploy HATA ile bitti — Actions log'una bakın.",
  error: "Tetikleme başarısız.",
};

interface RunSummary {
  id: number;
  event: string;
  status: string;
  conclusion: string | null;
  html_url: string;
  created_at: string;
}

function CloudIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      width="1em"
      height="1em"
      aria-hidden
    >
      <path d="M12 3v12" strokeLinecap="round" />
      <path d="M7 8l5-5 5 5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4 15v3a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3v-3" strokeLinecap="round" />
    </svg>
  );
}

function DeployTool({ triggerUrl, triggerSecret }: { triggerUrl: string; triggerSecret: string }) {
  const [sites, setSites] = useState<SiteId[]>(["com"]);
  const [envName, setEnvName] = useState<EnvName>("staging");
  const [phase, setPhase] = useState<Phase>("idle");
  const [message, setMessage] = useState("");
  const [runUrl, setRunUrl] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
    };
  }, []);

  const toggleSite = useCallback((id: SiteId, checked: boolean) => {
    setSites((prev) => (checked ? [...prev, id] : prev.filter((s) => s !== id)));
  }, []);

  const startPolling = useCallback((dispatchedAt: number) => {
    let runId: number | null = null;
    timerRef.current = window.setInterval(() => {
      void (async () => {
        try {
          const res = await fetch(`${GH_RUNS_API}?per_page=10`);
          if (!res.ok) return; // ara poll hatası — sessizce tekrar dener
          const data = (await res.json()) as { workflow_runs?: RunSummary[] };
          const runs = data.workflow_runs ?? [];
          const mine =
            runs.find(
              (r) =>
                r.event === "repository_dispatch" &&
                new Date(r.created_at).getTime() >= dispatchedAt - 5000 &&
                (runId === null || r.id === runId),
            ) ?? null;
          if (!mine) return;
          if (runId === null) {
            runId = mine.id;
            setRunUrl(mine.html_url);
          }
          if (mine.status === "completed") {
            setPhase(mine.conclusion === "success" ? "success" : "failure");
            if (timerRef.current !== null) window.clearInterval(timerRef.current);
            timerRef.current = null;
          } else {
            setPhase("running");
          }
        } catch {
          // ağ hatası — sonraki tikte tekrar dener
        }
      })();
    }, POLL_MS);
  }, []);

  const dispatch = useCallback(async () => {
    setPhase("dispatching");
    setMessage("");
    setRunUrl(null);
    try {
      const res = await fetch(triggerUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-trigger-secret": triggerSecret },
        body: JSON.stringify({ sites: sites.join(","), env: envName }),
      });
      if (!res.ok) {
        const detail = await res.text();
        throw new Error(`tetikleyici ${res.status}: ${detail.slice(0, 200)}`);
      }
      setPhase("waiting");
      if (envName === "prod") {
        setMessage("Prod: GitHub'da onayın gerekecek — Actions sayfasından onayla.");
      }
      startPolling(Date.now());
    } catch (err) {
      setPhase("error");
      setMessage(err instanceof Error ? err.message : "Bilinmeyen hata");
    }
  }, [triggerUrl, triggerSecret, sites, envName, startPolling]);

  const busy = phase === "dispatching" || phase === "waiting" || phase === "running";

  return (
    <Card padding={4}>
      <Stack space={4}>
        <Text size={2} weight="semibold">
          Siteyi yeniden derle ve yayına al
        </Text>
        <Text size={1} muted>
          CRM&apos;de Publish edilen içerik, site yeniden derlenene kadar yayında görünmez (statik
          site). Buradan derlemeyi tetiklersin.
        </Text>

        <Stack space={2}>
          <Text size={1} weight="semibold">
            Siteler
          </Text>
          {SITES.map((site) => (
            <Checkbox
              key={site.id}
              checked={sites.includes(site.id)}
              onChange={(event) => toggleSite(site.id, event.target.checked)}
              label={site.label}
            />
          ))}
        </Stack>

        <Stack space={2}>
          <Text size={1} weight="semibold">
            Ortam
          </Text>
          <Radio
            checked={envName === "staging"}
            onChange={() => setEnvName("staging")}
            name="deploy-env"
            label="Staging (test — tek tıkla)"
          />
          <Radio
            checked={envName === "prod"}
            onChange={() => setEnvName("prod")}
            name="deploy-env"
            label="Prod (canlı site — GitHub'da onayın gerekir)"
          />
        </Stack>

        <Flex align="center" gap={3}>
          <Button
            tone={envName === "prod" ? "positive" : "primary"}
            text={envName === "prod" ? "Prod deploy talep et" : "Yayına Al"}
            icon={CloudIcon}
            disabled={busy || sites.length === 0}
            onClick={() => void dispatch()}
          />
          {busy && <Spinner />}
          {phase !== "idle" && (
            <Text size={1} muted>
              {PHASE_TEXT[phase]}
            </Text>
          )}
        </Flex>

        {message && (
          <Card
            padding={3}
            radius={2}
            tone={phase === "error" || phase === "failure" ? "critical" : "transparent"}
            border
          >
            <Text size={1}>{message}</Text>
          </Card>
        )}
        {runUrl && (
          <Text size={1}>
            <a href={runUrl} target="_blank" rel="noreferrer noopener">
              GitHub Actions çalıştırmasını aç ↗
            </a>
          </Text>
        )}
      </Stack>
    </Card>
  );
}

export interface DeployToolConfig {
  triggerUrl: string;
  triggerSecret: string;
}

/** Tool fabrikası — sanity.config.ts'in `tools` dizisine doğrudan girer. */
export function createDeployTool(config: DeployToolConfig): Tool {
  const { triggerUrl, triggerSecret } = config;
  return {
    name: "deploy",
    title: "Yayına Al",
    icon: CloudIcon,
    component: () => <DeployTool triggerUrl={triggerUrl} triggerSecret={triggerSecret} />,
  };
}

// Bilinçli olarak definePlugin KULLANILMIYOR: 'sanity' paketinden değer
// importu, bu dosyadaki @sanity/ui props tip çözümlemesini çökertiyor
// (aynı içerikli kopya temiz derlenirken orijinalde `space` prop'ları
// `undefined` olarak çözülüyordu — TS2322). `tools` config anahtarı
// doğrudan Tool[] beklediğinden Tool fabrikası yeterli; type Tool importu
// güvende (yalnız değer importu zehirliyor).
