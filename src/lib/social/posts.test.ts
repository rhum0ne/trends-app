import { describe, expect, it } from "vitest";
import { buildPost, buildPostKit, graphemes, linkFacet, postLength, LIMITS, type SocialTrend } from "./posts";

const t = (over: Partial<SocialTrend> = {}): SocialTrend => ({
  slug: "spotify-wrapped-2026",
  path: "/trends/music/spotify-wrapped-2026",
  topic: "Spotify Wrapped 2026",
  title: "wrapped",
  why: "Everyone is sharing their year in music, and brands are joining with their own recaps.",
  heat: 82,
  angles: [{ tag: "Focus", title: "Your product's own year in review", example: "Our year: the features you used most.", fits: "X, LinkedIn" }],
  brand_safe: true,
  ...over,
});

describe("buildPost", () => {
  it("says the trend, its heat, why, a post idea and a tracked link", () => {
    const p = buildPost(t(), "bluesky");
    expect(p.text).toContain("Today's internet weather: Spotify Wrapped 2026, 82°.");
    expect(p.text).toContain("Post idea for makers: Your product's own year in review.");
    expect(p.text.endsWith("https://trends.uptake.me/trends/music/spotify-wrapped-2026?utm_source=bluesky&utm_medium=social")).toBe(true);
    expect(p.text).not.toMatch(/viral/i);
  });

  it("stays within each network's limit, dropping the idea then clipping why", () => {
    const long = t({ why: "word ".repeat(120).trim() + "." });
    for (const n of ["bluesky", "mastodon", "x", "threads"] as const) {
      const p = buildPost(long, n);
      expect(postLength(p.text, n)).toBeLessThanOrEqual(LIMITS[n]);
      expect(p.text).toContain(p.url);
    }
    expect(buildPost(long, "x").text).not.toContain("Post idea");
  });

  it("warns when the trend is not brand-safe", () => {
    expect(buildPost(t({ brand_safe: false }), "x").text).toContain("Handle with care");
  });

  it("writes a longer LinkedIn post with the example and the other trends", () => {
    const p = buildPost(t(), "linkedin", [t({ slug: "gta-6", topic: "GTA VI", heat: 70 })]);
    expect(p.text).toContain('"Our year: the features you used most."');
    expect(p.text).toContain("Also heating up: GTA VI (70°).");
  });
});

describe("buildPostKit", () => {
  it("prepares one post per network for the trend of the day", () => {
    const kit = buildPostKit([t({ slug: "a", path: "/trends/music/a" }), t({ slug: "b", path: "/trends/music/b" })], "b");
    expect(kit.map((p) => p.network)).toEqual(["x", "linkedin", "threads", "bluesky"]);
    expect(kit.every((p) => p.url.includes("/trends/music/b?"))).toBe(true);
    expect(buildPostKit([])).toEqual([]);
  });
});

describe("Bluesky helpers", () => {
  it("counts graphemes and places the link facet in UTF-8 bytes", () => {
    expect(graphemes("82°")).toBe(3);
    const text = "Heat 82° here: https://x.y/z";
    const f = linkFacet(text, "https://x.y/z")!;
    expect(f.index.byteStart).toBe(new TextEncoder().encode("Heat 82° here: ").length);
    expect(f.index.byteEnd - f.index.byteStart).toBe("https://x.y/z".length);
    expect(linkFacet("no link", "https://x.y")).toBeNull();
  });
});
