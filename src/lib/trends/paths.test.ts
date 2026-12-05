import { describe, expect, it } from "vitest";
import { categoryPath, isCategory, slugFromTrendLink, trendPath } from "./paths";

describe("trendPath", () => {
  it("uses the frozen url category, not the current one", () => {
    expect(trendPath({ slug: "psg", category: "culture", url_category: "sport" })).toBe("/trends/sport/psg");
  });
  it("falls back to the current category", () => {
    expect(trendPath({ slug: "gta-6", category: "gaming" })).toBe("/trends/gaming/gta-6");
    expect(trendPath({ slug: "gta-6", category: "gaming", url_category: null })).toBe("/trends/gaming/gta-6");
  });
});

describe("categories", () => {
  it("builds category paths and validates names", () => {
    expect(categoryPath("ai")).toBe("/trends/ai");
    expect(isCategory("sport")).toBe(true);
    expect(isCategory("foot")).toBe(false);
  });
});

describe("slugFromTrendLink", () => {
  it("reads new and old links", () => {
    expect(slugFromTrendLink("https://trends.uptake.me/trends/sport/psg?utm_source=x")).toBe("psg");
    expect(slugFromTrendLink("https://trends.uptake.me/t/gta-6")).toBe("gta-6");
    expect(slugFromTrendLink("gta vi")).toBeNull();
  });
});
