import { describe, expect, it } from "vitest";

import { parseInstagramShortcode, parseMediaEmbedUrl, parseYouTubeId } from "../src/media-url";

describe("parseYouTubeId", () => {
  it("parses watch, youtu.be, embed, shorts and live forms", () => {
    expect(parseYouTubeId("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
    expect(parseYouTubeId("https://youtube.com/watch?si=x&v=AbC_dEfGhIj")).toBe("AbC_dEfGhIj");
    expect(parseYouTubeId("https://youtu.be/dQw4w9WgXcQ?si=share")).toBe("dQw4w9WgXcQ");
    expect(parseYouTubeId("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ")).toBe(
      "dQw4w9WgXcQ",
    );
    expect(parseYouTubeId("https://m.youtube.com/shorts/dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
    expect(parseYouTubeId("https://www.youtube.com/live/dQw4w9WgXcQ?feature=share")).toBe(
      "dQw4w9WgXcQ",
    );
  });

  it("accepts a bare video id", () => {
    expect(parseYouTubeId("dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
    expect(parseYouTubeId("  dQw4w9WgXcQ  ")).toBe("dQw4w9WgXcQ");
  });

  it("rejects non-YouTube addresses and malformed ids", () => {
    expect(parseYouTubeId("https://www.instagram.com/p/Cabc123/")).toBeNull();
    expect(parseYouTubeId("https://example.com/watch?v=dQw4w9WgXcQ")).toBeNull();
    expect(parseYouTubeId("https://www.youtube.com/watch")).toBeNull();
    expect(parseYouTubeId("https://www.youtube.com/watch?v=short")).toBeNull();
    expect(parseYouTubeId("")).toBeNull();
    // Tireli kelime 11 karakter olsa bile adres değilse URL kalıpları şart;
    // çıplak kimlik kabulü tam 11 karaktere sıkı (test bulgusu: "not-a-url").
    expect(parseYouTubeId("not-a-url")).toBeNull();
    // javascript: gibi şemalar — Security: her zaman null.
    expect(parseYouTubeId("javascript:alert(1)")).toBeNull();
  });
});

describe("parseInstagramShortcode", () => {
  it("parses post, tv and reel forms", () => {
    expect(parseInstagramShortcode("https://www.instagram.com/p/CxYz1234567/")).toBe("CxYz1234567");
    expect(parseInstagramShortcode("https://instagram.com/tv/CxYz1234567?utm=x")).toBe(
      "CxYz1234567",
    );
    expect(parseInstagramShortcode("https://www.instagram.com/reel/CxYz1234567/")).toBe(
      "CxYz1234567",
    );
    expect(parseInstagramShortcode("https://www.instagram.com/reels/CxYz1234567")).toBe(
      "CxYz1234567",
    );
  });

  it("rejects profiles and non-Instagram hosts", () => {
    expect(parseInstagramShortcode("https://www.instagram.com/dentaliva/")).toBeNull();
    expect(parseInstagramShortcode("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toBeNull();
    expect(parseInstagramShortcode("")).toBeNull();
  });
});

describe("parseMediaEmbedUrl", () => {
  it("builds the in-page embed URL for YouTube", () => {
    const parsed = parseMediaEmbedUrl("youtube", "https://youtu.be/dQw4w9WgXcQ?si=share");
    expect(parsed).toEqual({
      platform: "youtube",
      id: "dQw4w9WgXcQ",
      embedUrl: "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
    });
  });

  it("builds the captioned embed URL for Instagram posts and reels", () => {
    expect(
      parseMediaEmbedUrl("instagram", "https://www.instagram.com/p/CxYz1234567/")?.embedUrl,
    ).toBe("https://www.instagram.com/p/CxYz1234567/embed/captioned/");
    expect(
      parseMediaEmbedUrl("instagram", "https://www.instagram.com/reels/CxYz1234567")?.embedUrl,
    ).toBe("https://www.instagram.com/reel/CxYz1234567/embed/captioned/");
  });

  it("returns null for unknown platforms and mismatched addresses", () => {
    expect(parseMediaEmbedUrl(undefined, "https://youtu.be/dQw4w9WgXcQ")).toBeNull();
    expect(parseMediaEmbedUrl("youtube", "https://www.instagram.com/p/CxYz1234567/")).toBeNull();
    expect(parseMediaEmbedUrl("instagram", "https://youtu.be/dQw4w9WgXcQ")).toBeNull();
  });
});
