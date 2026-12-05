import { describe, expect, it } from "vitest";
import { buildConfirmEmail, buildDailyEmail, unsubscribeUrl, type NewsletterTrend } from "./email";

const t = (slug: string, over: Partial<NewsletterTrend> = {}): NewsletterTrend => ({
  slug,
  path: `/trends/tech/${slug}`,
  topic: `Topic ${slug}`,
  title: slug,
  why: `Why ${slug} is heating up.`,
  heat: 80,
  angles: [
    { tag: "Focus", title: "Angle one", example: "Example <one>", fits: "X" },
    { tag: "Craft", title: "Angle two", example: "Example two", fits: "LinkedIn" },
  ],
  brand_safe: true,
  risk: null,
  is_top: false,
  lifespan: "3-7 days",
  ...over,
});

describe("buildDailyEmail", () => {
  it("leads with the trend of the day and its post idea, then up to 4 others", () => {
    const list = [t("a"), t("b", { is_top: true, heat: 91 }), t("c"), t("d"), t("e"), t("f")];
    const m = buildDailyEmail(list, { unsubscribe: unsubscribeUrl("tok") })!;
    expect(m.subject).toBe("Topic b is heating up (91°) · trends°");
    expect(m.html).toContain("Post idea · Focus");
    expect(m.html).toContain("Example &lt;one&gt;");
    expect(m.html).toContain("/trends/tech/b/og");
    expect(m.html).toContain("See all 2 post angles");
    expect(m.text.match(/^- /gm)).toHaveLength(4);
    expect(m.html).toContain("action=unsubscribe&amp;token=tok");
    expect(m.text).toContain("Unsubscribe: https://trends.uptake.me/newsletter?action=unsubscribe&token=tok");
    expect(m.html).toContain("https://uptake.me/?ut=trends");
    expect(m.html).toContain("Google Trends");
  });

  it("warns when the trend of the day is not brand-safe", () => {
    const m = buildDailyEmail([t("a", { brand_safe: false, risk: "The topic is divisive." })], { unsubscribe: "u" })!;
    expect(m.html).toContain("Handle with care.</strong> The topic is divisive.");
  });

  it("sends nothing on a day without trends", () => {
    expect(buildDailyEmail([], { unsubscribe: "u" })).toBeNull();
  });
});

describe("buildConfirmEmail", () => {
  it("links to the confirmation page with the token", () => {
    const m = buildConfirmEmail("abc");
    expect(m.text).toContain("https://trends.uptake.me/newsletter?action=confirm&token=abc");
  });
});
