import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";

import { MediaFacade } from "../components/media-facade";
import { MediaGrid } from "../components/media-grid";
import { MediaEmbedsSection } from "../components/sections/media-embeds";
import { splitByLimit } from "../src/content/media";
import type { MediaEmbedItem } from "../src/content/home";

// DSN-116: YouTube ızgarası + Instagram şeridi AYRI — CRM limiti,
// sayfa-içi oynatma (yönlendirme yok; issue #439), copyless başlık.
// DSN-117: IG kartında kapak-üstü başlık (video başlayınca gider) — kapak
// CRM'den (poster), boşsa iframe + alt bandı fallback.

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

const video = (id: string, caption: string): MediaEmbedItem => ({
  url: `https://www.youtube.com/watch?v=${id}`,
  caption: { tr: caption },
});
const post = (code: string, caption: string, withPoster = false): MediaEmbedItem => ({
  url: `https://www.instagram.com/p/${code}/`,
  caption: { tr: caption },
  ...(withPoster
    ? {
        poster: {
          ref: "image-0123456789abcdef0123456789abcdef01234567-540x960-jpg",
          alt: { tr: "Avcılar kliniğimizden kapak" },
        },
      }
    : {}),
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
  instagram: [post("CxYz1234567", "Avcılar kliniğimiz", true)],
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
    expect((two.match(/DHH1234567/g) ?? []).length).toBeGreaterThan(0);
    expect((two.match(/aspect-video hidden/g) ?? []).length).toBe(3); // YT limiti etkilenmez
    const zero = render({ instagramLimit: 0 });
    expect(zero).not.toContain("Kliniğimizden anlar");
  });

  it("renders only the Instagram strip when the video list is empty", () => {
    const html = render({ videos: [] });
    expect(html).not.toContain("Hastalarımızın Görüşleri");
    expect(html).not.toContain("i.ytimg.com");
    // Kapaklı IG kartı facade'te — iframe ilk boyamada yok.
    expect(html).toContain("Avcılar kliniğimiz");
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
    expect(html).not.toContain("Kliniğimizden anlar");
    // Başlıklar yok ama kartlar ve şerit (kaption overlay'iyle) durur.
    expect(html).toContain("i.ytimg.com");
    expect(html).toContain("Avcılar kliniğimiz");
  });

  it("drops unrecognized or foreign-platform urls silently", () => {
    const html = render({
      videos: [{ url: "https://www.instagram.com/p/CxYz1234567/" }, { url: "not-a-url" }],
      instagram: [{ url: "https://youtu.be/dQw4w9WgXcQ" }],
    });
    expect(html).not.toContain("i.ytimg.com");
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

describe("Instagram card poster (DSN-117)", () => {
  it("renders cover facade with overlay caption and no caption band below", () => {
    const html = render();
    // Kapak: CRM asset'inin CDN adresi (sanityImageUrl — refToBase öneki
    // "image-"ı kırpar, "-jpg" → ".jpg" olur).
    expect(html).toContain("cdn.sanity.io/images/");
    expect(html).toContain("0123456789abcdef0123456789abcdef01234567-540x960.jpg");
    expect(html).toContain("İzle");
    expect(html).toContain(">Instagram<");
    expect(html).toContain("Avcılar kliniğimiz");
    // Başlık overlay'de — çerçeve altındaki band YOK.
    expect(html).not.toContain("border-t border-[var(--dvn-line-soft)] px-5 py-4");
    // Tıkla-oynat: captioned iframe İLK BOYAMADA YOK.
    expect(html).not.toContain("embed/captioned");
  });

  it("falls back to the plain iframe + caption band without a poster", () => {
    const html = render({ instagram: [post("CxYz1234567", "Avcılar kliniğimiz")] });
    expect(html).toContain("https://www.instagram.com/p/CxYz1234567/embed/captioned/");
    expect(html).toContain("border-t border-[var(--dvn-line-soft)] px-5 py-4");
  });

  it("keeps video cards and drops the strip when the IG list empties", () => {
    const html = render({
      videos: [video("aaaaaaaaaaa", "Bana Gülümsememi Geri Verdiniz")],
      instagram: [],
      videoLimit: 3,
    });
    expect(html).toContain("i.ytimg.com");
    expect(html).not.toContain("Kliniğimizden anlar");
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

describe("MediaFacade click-to-play (DSN-111/116/117)", () => {
  let root: Root | null = null;
  let container: HTMLElement | null = null;

  function mount(props: Parameters<typeof MediaFacade>[0]): HTMLElement {
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    act(() => root!.render(<MediaFacade {...props} />));
    return container;
  }

  function cleanup(): void {
    if (root) act(() => root!.unmount());
    container?.remove();
    root = null;
    container = null;
  }

  afterEach(cleanup);

  it("renders a poster button first, swaps to the in-page iframe on click", () => {
    const el = mount({
      posterUrl: "https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg",
      playTitle: "Klinik turu",
      embedSrc:
        "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1&rel=0&modestbranding=1",
      embedTitle: "Klinik turu",
      iframeAllow: "autoplay; fullscreen",
    });
    const button = el.querySelector("button");
    expect(button).not.toBeNull();
    expect(button!.getAttribute("aria-label")).toBe("Videoyu oynat: Klinik turu");
    expect(el.querySelector("img[src*='i.ytimg.com']")).not.toBeNull();
    expect(el.querySelector("iframe")).toBeNull();

    act(() => (button as HTMLButtonElement).click());
    const iframe = el.querySelector("iframe");
    expect(iframe).not.toBeNull();
    expect(iframe!.getAttribute("src")).toBe(
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1&rel=0&modestbranding=1",
    );
    expect(iframe!.getAttribute("allow")).toBe("autoplay; fullscreen");
    expect(iframe!.getAttribute("allowFullScreen")).not.toBeNull();
    // Overlay kayboldu — chrome (buton/başlık/çıkartma) yerini iframe'e bıraktı.
    expect(el.querySelector("button")).toBeNull();
    expect(el.textContent).not.toContain("Klinik turu");
  });

  it("renders the Instagram embed without an allow list and hides the caption on play", () => {
    const el = mount({
      posterUrl: "/assets/images/image-0123456789abcdef-540x960-jpg",
      playTitle: "Avcılar kliniğimiz",
      embedSrc: "https://www.instagram.com/p/CxYz1234567/embed/captioned/",
      embedTitle: "Avcılar kliniğimiz",
      tag: "Instagram",
      tagIcon: "instagram",
      badge: "İzle",
      caption: "Avcılar kliniğimiz",
      imageAlt: "kapak",
    });
    expect(el.querySelector("img")!.getAttribute("alt")).toBe("kapak");
    expect(el.textContent).toContain("Avcılar kliniğimiz");

    act(() => (el.querySelector("button") as HTMLButtonElement).click());
    const iframe = el.querySelector("iframe");
    expect(iframe).not.toBeNull();
    expect(iframe!.getAttribute("src")).toBe(
      "https://www.instagram.com/p/CxYz1234567/embed/captioned/",
    );
    // IG embed'i allow listesi istemez.
    expect(iframe!.getAttribute("allow")).toBeNull();
    // "video başladığında gitsin" — başlık/çıkartma kayboldu.
    expect(el.textContent).not.toContain("Avcılar kliniğimiz");
    expect(el.textContent).not.toContain("İzle");
  });

  it("falls back to the generic play label without a caption", () => {
    const el = mount({
      posterUrl: "https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg",
      embedSrc: "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
    });
    expect(el.querySelector("button")!.getAttribute("aria-label")).toBe("Videoyu oynat");
  });
});
