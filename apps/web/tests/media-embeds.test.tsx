import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";

import { MediaGrid } from "../components/media-grid";
import { MediaEmbedsSection } from "../components/sections/media-embeds";
import { YouTubeFacade } from "../components/youtube-facade";
import { splitByLimit } from "../src/content/media";
import type { MediaEmbedItem } from "../src/content/home";

// DSN-116 (issue #451): YouTube ızgarası + Instagram şeridi AYRI — CRM
// limiti, sayfa-içi oynatma (yönlendirme yok; issue #439), copyless başlık.

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

const video = (id: string, caption: string): MediaEmbedItem => ({
  url: `https://www.youtube.com/watch?v=${id}`,
  caption: { tr: caption },
});
const post = (code: string, caption: string): MediaEmbedItem => ({
  url: `https://www.instagram.com/p/${code}/`,
  caption: { tr: caption },
});

const sixVideos = [
  video("aaaaaaaaaaa", "Bana Gülümsememi Geri Verdiniz"),
  video("bbbbbbbbbbb", "Kendime Olan Güvenimi Geri Kazandım"),
  video("ccccccccccc", "Bana Gülümsememi Geri Verdiniz — 2"),
  video("ddddddddddd", "Bana Gülümsememi Geri Verdiniz — 3"),
  video("eeeeeeeeeee", "Kendime Olan Güvenimi Geri Kazandım — 2"),
  video("fffffffffff", "Kendime Olan Güvenimi Geri Kazandım — 3"),
];

const base = {
  videos: sixVideos,
  videoLimit: 3,
  instagram: [post("CxYz1234567", "Avcılar kliniğimiz")],
  instagramLimit: 1,
  eyebrow: "Hasta Videoları",
  heading: "Hastalarımızın Görüşleri",
  lead: "Hayal ettiğiniz gülüşe kavuştuğunuzu görmek bizleri çok mutlu etti.",
  instagramEyebrow: "Reels",
  instagramHeading: "Kliniğimizden anlar",
};

const render = (props: Partial<typeof base> = {}) =>
  renderToStaticMarkup(<MediaEmbedsSection {...base} {...props} />);

afterEach(() => {
  document.body.innerHTML = "";
});

describe("MediaEmbedsSection (DSN-116)", () => {
  it("renders the YouTube grid and the Instagram strip as separate blocks", () => {
    const html = render();
    expect(html).toContain("Hastalarımızın Görüşleri");
    expect(html).toContain("Kliniğimizden anlar");
    // YouTube: poster facade — iframe İLK BOYAMADA YOK (LCP).
    expect(html).toContain("i.ytimg.com/vi/aaaaaaaaaaa/hqdefault.jpg");
    expect(html).not.toContain("youtube-nocookie.com/embed");
    // Instagram: resmî captioned embed iframe — şerit kendi bloğunda.
    expect(html).toContain("https://www.instagram.com/p/CxYz1234567/embed/captioned/");
    expect(html).toContain("İzle");
    expect(html).toContain(">YouTube<");
  });

  it("shows limit cards directly and keeps the rest behind the expand button", () => {
    const html = render({ videoLimit: 3 });
    // Altı kart da markup'ta (posters lazy) ama son üçü hidden.
    expect((html.match(/aspect-video/g) ?? []).length).toBe(6);
    expect((html.match(/aspect-video hidden/g) ?? []).length).toBe(3);
    expect(html).toContain("Daha Fazlasını Keşfedin");
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('aria-controls="media-video-grid"');
  });

  it("renders no button when every video fits the limit", () => {
    const html = render({ videoLimit: 6 });
    expect(html).not.toContain("Daha Fazlasını Keşfedin");
    expect(html).not.toContain("aspect-video hidden");
  });

  it("defaults the limit to 3 when the CRM field is unset", () => {
    const html = render({ videoLimit: undefined });
    expect((html.match(/aspect-video hidden/g) ?? []).length).toBe(3);
  });

  it("cuts the Instagram strip to its own limit (0 hides the strip entirely)", () => {
    const two = render({
      instagram: [post("CxYz1234567", "A"), post("DHH1234567", "B")],
      instagramLimit: 2,
    });
    expect((two.match(/embed\/captioned/g) ?? []).length).toBe(2);
    const zero = render({ instagramLimit: 0 });
    expect(zero).not.toContain("embed/captioned");
    expect(zero).not.toContain("Kliniğimizden anlar");
  });

  it("renders only the Instagram strip when the video list is empty", () => {
    const html = render({ videos: [] });
    expect(html).not.toContain("Hastalarımızın Görüşleri");
    expect(html).not.toContain("i.ytimg.com");
    expect(html).toContain("embed/captioned");
  });

  it("renders copyless — no heading block without copy", () => {
    const html = render({
      eyebrow: undefined,
      heading: undefined,
      lead: undefined,
      instagramEyebrow: undefined,
      instagramHeading: undefined,
    });
    expect(html).not.toContain("Hasta Videoları");
    // Başlıklar yok ama kartlar ve şerit durur.
    expect(html).toContain("i.ytimg.com");
    expect(html).toContain("embed/captioned");
  });

  it("drops unrecognized or foreign-platform urls silently", () => {
    const html = render({
      videos: [{ url: "https://www.instagram.com/p/CxYz1234567/" }, { url: "not-a-url" }],
      instagram: [{ url: "https://youtu.be/dQw4w9WgXcQ" }],
    });
    expect(html).not.toContain("i.ytimg.com");
    expect(html).not.toContain("embed/captioned");
    // Tüm ögeler düştüyse bölüm tamamen yok.
    expect(html).not.toContain("Hastalarımızın Görüşleri");
  });

  it("renders nothing without items", () => {
    expect(render({ videos: [], instagram: [] })).toBe("");
  });

  it("renders no external links — the page never redirects (issue #439)", () => {
    const html = render();
    expect(html).not.toContain("<a ");
    expect(html).not.toContain("target=");
    expect(html).not.toContain("srcdoc=");
  });
});

describe("splitByLimit (DSN-116)", () => {
  it("slices at the limit and keeps the tail", () => {
    const { visible, extra } = splitByLimit([1, 2, 3, 4, 5], 3);
    expect(visible).toEqual([1, 2, 3]);
    expect(extra).toEqual([4, 5]);
  });

  it("falls back to 3 on unset/null/zero/negative limits", () => {
    expect(splitByLimit([1, 2, 3, 4], undefined).visible).toEqual([1, 2, 3]);
    expect(splitByLimit([1, 2, 3, 4], 0).visible).toEqual([1, 2, 3]);
    expect(splitByLimit([1, 2, 3, 4], -2).visible).toEqual([1, 2, 3]);
    expect(splitByLimit([1, 2, 3, 4], 2.9).visible).toEqual([1, 2]);
  });

  it("keeps everything when the limit exceeds the list", () => {
    const { visible, extra } = splitByLimit([1, 2], 5);
    expect(visible).toEqual([1, 2]);
    expect(extra).toEqual([]);
  });
});

describe("MediaGrid expand (DSN-116)", () => {
  let root: Root | null = null;
  let container: HTMLElement | null = null;

  function mount(limit: number): HTMLElement {
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    act(() =>
      root!.render(
        <MediaGrid limit={limit} gridId="grid">
          {[1, 2, 3, 4, 5].map((n) => (
            <div key={n} className="card">
              {n}
            </div>
          ))}
        </MediaGrid>,
      ),
    );
    return container;
  }

  function cleanup(): void {
    if (root) act(() => root!.unmount());
    container?.remove();
    root = null;
    container = null;
  }

  afterEach(cleanup);

  it("hides cards beyond the limit, reveals them on click and relabels", () => {
    const el = mount(2);
    const button = el.querySelector("button");
    expect(button).not.toBeNull();
    expect(button!.textContent).toContain("Daha Fazlasını Keşfedin");
    expect(el.querySelectorAll(".card:not(.hidden)").length).toBe(2);
    expect(el.querySelectorAll(".card.hidden").length).toBe(3);

    act(() => (button as HTMLButtonElement).click());
    expect(el.querySelectorAll(".card.hidden").length).toBe(0);
    expect(el.querySelector("button")!.getAttribute("aria-expanded")).toBe("true");
    expect(el.querySelector("button")!.textContent).toContain("Daha Az Göster");

    act(() => (el.querySelector("button") as HTMLButtonElement).click());
    expect(el.querySelectorAll(".card.hidden").length).toBe(3);
  });

  it("renders no button when the list fits the limit", () => {
    const el = mount(9);
    expect(el.querySelector("button")).toBeNull();
    expect(el.querySelectorAll(".card.hidden").length).toBe(0);
  });
});

describe("YouTubeFacade chrome (DSN-116)", () => {
  it("renders the poster button with tag, badge and caption chrome", () => {
    const html = renderToStaticMarkup(
      <YouTubeFacade
        id="dQw4w9WgXcQ"
        title="Klinik turu"
        tag="YouTube"
        badge="İzle"
        caption="Klinik turu"
      />,
    );
    expect(html).toContain("Videoyu oynat: Klinik turu");
    expect(html).toContain(">YouTube<");
    expect(html).toContain("İzle");
    expect(html).toContain("Klinik turu");
    expect(html).toContain("i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg");
    expect(html).not.toContain("youtube-nocookie.com/embed");
  });

  it("stays chromeless without optional props (DSN-111 behavior)", () => {
    const html = renderToStaticMarkup(<YouTubeFacade id="dQw4w9WgXcQ" />);
    expect(html).toContain("Videoyu oynat");
    expect(html).not.toContain(">YouTube<");
    expect(html).not.toContain("İzle");
  });
});
