import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";

import { MediaEmbedsSection } from "../components/sections/media-embeds";
import { YouTubeFacade } from "../components/youtube-facade";
import type { MediaEmbedItem } from "../src/content/home";

// DSN-111: medya gömüleri — CRM'den sıralanan YouTube/Instagram kartları,
// sayfa-içi oynatma (yönlendirme yok; issue #439).

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

const items: MediaEmbedItem[] = [
  {
    platform: "youtube",
    url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    caption: { tr: "Klinik turu" },
  },
  {
    platform: "instagram",
    url: "https://www.instagram.com/p/CxYz1234567/",
    caption: { tr: "Gülüş tasarımı" },
  },
];

const render = (props: Parameters<typeof MediaEmbedsSection>[0]) =>
  renderToStaticMarkup(<MediaEmbedsSection {...props} />);

afterEach(() => {
  document.body.innerHTML = "";
});

describe("MediaEmbedsSection (DSN-111)", () => {
  it("renders mixed platforms in array order with in-page embeds", () => {
    const html = render({ items, eyebrow: "Medya", heading: "Videolar ve Instagram" });
    expect(html).toContain("Videolar ve Instagram");
    expect(html).toContain("Klinik turu");
    expect(html).toContain("Gülüş tasarımı");
    // YouTube: poster facade — iframe İLK BOYAMADA YOK (LCP).
    expect(html).toContain("i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg");
    expect(html).not.toContain("youtube-nocookie.com/embed");
    // Instagram: resmî captioned embed iframe — gönderi /p/ yolunda.
    expect(html).toContain("https://www.instagram.com/p/CxYz1234567/embed/captioned/");
    // Sıra: CRM dizisi korunur (YouTube poster'i Instagram iframe'inden önce).
    expect(html.indexOf("i.ytimg.com")).toBeLessThan(html.indexOf("instagram.com/p/"));
  });

  it("renders no external links — the page never redirects (issue #439)", () => {
    const html = render({ items, heading: "Medya" });
    // <a> etiketi YOK: markup'ta tek bir dış gezinti yüzeyi bile yok.
    expect(html).not.toContain("<a ");
    expect(html).not.toContain("target=");
    // Façade aşamasında iframe dışında gezindirici nitelik yok.
    expect(html).not.toContain("srcdoc=");
  });

  it("drops unrecognized or platform-mismatched entries silently", () => {
    const html = render({
      items: [
        { platform: "youtube", url: "https://www.instagram.com/p/CxYz1234567/" },
        { platform: "instagram", url: "https://youtu.be/dQw4w9WgXcQ" },
        { platform: "youtube", url: "not-a-url" },
      ],
      heading: "Medya",
    });
    expect(html).not.toContain("i.ytimg.com");
    expect(html).not.toContain("instagram.com/p/");
    // Tüm ögeler düştüyse bölüm tamamen yok.
    expect(html).not.toContain("Medya");
  });

  it("renders nothing without items", () => {
    expect(render({ items: [], heading: "Medya" })).toBe("");
  });
});

describe("YouTubeFacade click-to-play (DSN-111)", () => {
  let root: Root | null = null;
  let container: HTMLElement | null = null;

  function mount(title?: string): HTMLElement {
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    act(() => root!.render(<YouTubeFacade id="dQw4w9WgXcQ" title={title} />));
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
    const el = mount("Klinik turu");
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
    expect(iframe!.getAttribute("allowFullScreen")).not.toBeNull();
    // Facade butonu yerini iframe'e bıraktı — gezinti yüzeyi kalmadı.
    expect(el.querySelector("button")).toBeNull();
  });

  it("falls back to the generic play label without a caption", () => {
    const el = mount();
    expect(el.querySelector("button")!.getAttribute("aria-label")).toBe("Videoyu oynat");
  });
});
