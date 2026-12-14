import { afterEach, describe, expect, it, vi } from "vitest";
import { checkImageQueries, checkImageQuery, CATEGORY_IMAGE_QUERY, parseImageQueries } from "./queries";
import { brightness, pickPhoto, searchPexels, searchUrl, usablePhotos, type PexelsPhoto } from "./pexels";
import { rankByVision, type VisionVerdict } from "./vision";
import { findBlockedWord, isBlocked } from "@/lib/blocklist";

const photo = (id: number, width = 2000, height = 1300): PexelsPhoto => ({
  id,
  width,
  height,
  url: `https://www.pexels.com/photo/${id}/`,
  photographer: "Someone",
  photographer_url: "https://www.pexels.com/@someone",
  avg_color: "#334455",
  alt: "A photo",
  src: { original: "o", large2x: `https://images.pexels.com/${id}.jpeg`, large: "l", medium: "m" },
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("checkImageQuery", () => {
  it("accepts a scene, and now the topic name", () => {
    expect(checkImageQuery("gaming night controller neon")).toEqual({ ok: true, query: "gaming night controller neon" });
    expect(checkImageQuery("Fortnite fans gaming")).toEqual({ ok: true, query: "fortnite fans gaming" });
    expect(checkImageQuery("ps5 controller")).toEqual({ ok: true, query: "ps5 controller" });
  });
  it("rejects official visuals, blocked words, non-latin text and bad lengths", () => {
    expect(checkImageQuery("fortnite cover art").reason).toBe("asks for an official visual");
    expect(checkImageQuery("game logo neon").reason).toBe("asks for an official visual");
    expect(checkImageQuery("war zone street").reason).toBe("blocked word");
    expect(checkImageQuery("neon").reason).toBe("word count");
    expect(checkImageQuery("one two three four five six seven").reason).toBe("word count");
    expect(checkImageQuery("東京 夜景").reason).toBe("not plain english words");
  });
});

describe("checkImageQueries / parseImageQueries", () => {
  it("keeps up to 3 valid queries, best first, without duplicates", () => {
    const out = checkImageQueries("storm clouds green field | Fortnite logo | llama portrait bright sky | storm clouds green field | kids dancing schoolyard | x y", "gaming");
    expect(out.ok).toBe(true);
    expect(out.query).toBe("storm clouds green field | llama portrait bright sky | kids dancing schoolyard");
    expect(out.reasons).toHaveLength(1);
    expect(parseImageQueries(out.query)).toEqual(["storm clouds green field", "llama portrait bright sky", "kids dancing schoolyard"]);
  });
  it("falls back to the category query when nothing is valid", () => {
    expect(checkImageQueries("official poster | logo", "gaming")).toMatchObject({ ok: false, query: CATEGORY_IMAGE_QUERY.gaming });
    expect(checkImageQueries("", "music")).toMatchObject({ ok: false, query: CATEGORY_IMAGE_QUERY.music });
  });
  it("reads old single queries and empty values", () => {
    expect(parseImageQueries("gaming night controller neon")).toEqual(["gaming night controller neon"]);
    expect(parseImageQueries(null)).toEqual([]);
  });
});

describe("rankByVision", () => {
  const v = (index: number, score: number, extra: Partial<VisionVerdict> = {}): VisionVerdict => ({ index, score, brand_or_text: false, private_person: false, ...extra });
  it("picks the best allowed photo above the minimum score", () => {
    const photos = [photo(1), photo(2), photo(3), photo(4)];
    const out = rankByVision(photos, [v(1, 5), v(2, 9, { brand_or_text: true }), v(3, 8), v(4, 7, { private_person: true })]);
    expect(out.best).toEqual({ photo: photos[2], score: 8 });
    expect(out.ranked.map((r) => r.photo.id)).toEqual([3, 1]);
  });
  it("returns no photo under the minimum score", () => {
    expect(rankByVision([photo(1), photo(2)], [v(1, 4), v(2, 5)]).best).toBeNull();
  });
  it("prefers wide landscapes on equal scores, ignores unknown or duplicate indexes and clamps scores", () => {
    const photos = [photo(1, 1200, 800), photo(2)];
    const out = rankByVision(photos, [v(1, 7), v(2, 7), v(2, 1), v(9, 10), v(1.5, 10)]);
    expect(out.ranked.map((r) => r.photo.id)).toEqual([2, 1]);
    expect(rankByVision([photo(1)], [v(1, 14)]).best?.score).toBe(10);
  });
  it("drops photos the model did not rate", () => {
    expect(rankByVision([photo(1), photo(2)], [v(2, 6)]).ranked.map((r) => r.photo.id)).toEqual([2]);
  });
});

describe("usablePhotos", () => {
  it("skips used, dark and fileless photos", () => {
    const dark = { ...photo(2), avg_color: "#050505" };
    const noFile = { ...photo(3), src: { ...photo(3).src, large2x: "" } };
    expect(usablePhotos([photo(1), dark, noFile, photo(4)], new Set([4])).map((p) => p.id)).toEqual([1]);
  });
});

describe("pickPhoto", () => {
  it("skips recently used photos and prefers wide landscapes", () => {
    const photos = [photo(1), photo(2, 1200, 800), photo(3, 2400, 1600)];
    expect(pickPhoto(photos, new Set([1]))?.id).toBe(3);
    expect(pickPhoto([photo(2, 1200, 800)], new Set())?.id).toBe(2);
  });
  it("skips photos too dark to show through the thermal filter", () => {
    const dark = { ...photo(1), avg_color: "#090502" };
    expect(brightness("#090502")).toBeLessThan(0.05);
    expect(pickPhoto([dark, photo(2)], new Set())?.id).toBe(2);
    expect(pickPhoto([dark], new Set())).toBeNull();
    expect(pickPhoto([{ ...photo(3), avg_color: null }], new Set())?.id).toBe(3);
  });
  it("returns null for an empty or exhausted list", () => {
    expect(pickPhoto([], new Set())).toBeNull();
    expect(pickPhoto([photo(1)], new Set([1]))).toBeNull();
  });
});

describe("searchPexels", () => {
  it("does nothing without a key", async () => {
    vi.stubEnv("PEXELS_API_KEY", "");
    const fetchMock = vi.fn();
    expect(await searchPexels("city", fetchMock as never)).toEqual({ ok: false, reason: "no_key" });
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("sends the key and the documented parameters", async () => {
    vi.stubEnv("PEXELS_API_KEY", "test-key");
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ photos: [photo(7)] }), { status: 200 }));
    const res = await searchPexels("city lights", fetchMock as never);
    expect(res).toMatchObject({ ok: true });
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(searchUrl("city lights"));
    expect(url).toContain("orientation=landscape");
    expect(url).toContain("per_page=15");
    expect(url).toContain("size=large");
    expect((init.headers as Record<string, string>).Authorization).toBe("test-key");
  });
  it("reports 429 and errors without throwing", async () => {
    vi.stubEnv("PEXELS_API_KEY", "test-key");
    expect(await searchPexels("x y", (async () => new Response("", { status: 429 })) as never)).toEqual({ ok: false, reason: "rate_limited", status: 429 });
    expect(await searchPexels("x y", (async () => new Response("", { status: 500 })) as never)).toMatchObject({ ok: false, reason: "error" });
    expect(await searchPexels("x y", (async () => { throw Object.assign(new Error("t"), { name: "AbortError" }); }) as never)).toEqual({ ok: false, reason: "timeout" });
  });
});

describe("blocklist", () => {
  it("blocks whole words and phrases, not substrings", () => {
    expect(findBlockedWord("Earthquake in the region")).toBe("earthquake");
    expect(isBlocked("Star Wars Day")).toBe(false);
    expect(isBlocked("Shooting stars meteor shower")).toBe(true);
    expect(findBlockedWord("Plane crash today")).toBe("crash");
    expect(isBlocked("Black Friday deals")).toBe(false);
    expect(isBlocked(null, undefined, "")).toBe(false);
  });
});
