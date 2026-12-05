import { describe, expect, it } from "vitest";
import { buildRss, escapeXml, type FeedTrend } from "./rss";

const t = (slug: string, first_seen: string, over: Partial<FeedTrend> = {}): FeedTrend => ({
  slug,
  path: `/trends/tech/${slug}`,
  topic: `Topic ${slug}`,
  title: slug,
  category: "tech",
  why: "Why it's heating up & more.",
  heat: 70,
  angles: [{ tag: "Focus", title: "An angle", example: "An <example>", fits: "X" }],
  first_seen,
  brand_safe: true,
  image: null,
  ...over,
});

describe("buildRss", () => {
  it("lists each trend once, newest first, with its post idea and the upTake link", () => {
    const xml = buildRss([t("a", "2026-12-01"), t("b", "2026-12-04"), t("a", "2026-12-01")], "2026-12-05T05:35:00Z");
    expect(xml.match(/<item>/g)).toHaveLength(2);
    expect(xml.indexOf("/trends/tech/b<")).toBeLessThan(xml.indexOf("/trends/tech/a<"));
    expect(xml).toContain("<title>Topic b · 70°</title>");
    expect(xml).toContain("Post idea: An angle");
    expect(xml).toContain("An &amp;lt;example&amp;gt;");
    expect(xml).toContain("https://uptake.me/?ut=trends");
    expect(xml).toContain("Fri, 04 Dec 2026 05:30:00 GMT");
  });

  it("flags trends that are not brand-safe", () => {
    expect(buildRss([t("a", "2026-12-01", { brand_safe: false })], null)).toContain("Handle with care");
  });

  it("escapes XML", () => {
    expect(escapeXml(`a & <b> "c" 'd'`)).toBe("a &amp; &lt;b&gt; &quot;c&quot; &apos;d&apos;");
  });
});
