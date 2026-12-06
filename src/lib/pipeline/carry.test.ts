import { describe, expect, it } from "vitest";
import { carriedTrend, isCarried, mergeCarried, type CarryCandidate } from "./carry";
import { scoreDay } from "./score";
import type { CheckedTrend } from "@/lib/ai/checks";
import type { SourceResult } from "@/lib/sources";

const trend = (topic: string, key: string, over: Partial<CheckedTrend> = {}): CheckedTrend => ({
  topic,
  topic_key: key,
  signal_key: key,
  slug: key.replace(/ /g, "-"),
  title: topic.toLowerCase(),
  category: "music",
  why: "why",
  lifespan: "3-7 days",
  brand_safe: true,
  risk: null,
  audiences: [],
  angles: [],
  image_query: "a b",
  sources: [],
  maker_fit: 2,
  notes: [],
  ...over,
});

const DAY = "2026-12-06";

const cand = (t: CheckedTrend, over: Partial<CarryCandidate["last"]> = {}, expires = "2026-12-08T08:00:00Z"): CarryCandidate => ({
  trend: t,
  expires_at: expires,
  prevHeat: null,
  last: {
    day: "2026-12-05",
    heat: 80,
    forecast: [80, 64, 51, 40, 32],
    components: { spread: 0.5, strength: 0.5, sources: 0.5, momentum: 0.5, countries: 2, tracked: 40 },
    source_count: 2,
    top3_countries: 1,
    countries: [
      { code: "US", heat: 80 },
      { code: "FR", heat: 40 },
    ],
    ...over,
  },
});

describe("carriedTrend", () => {
  it("takes its heat from the forecast made on its last measured day", () => {
    const c = carriedTrend(DAY, cand(trend("Spotify Wrapped", "spotify wrapped")))!;
    expect(c.heat).toBe(64);
    expect(c.isNew).toBe(false);
    expect(c.heatChange).toBe(-16);
    expect(c.outlook.forecast[0]).toBe(64);
    expect(c.countries).toEqual([
      { code: "US", heat: 64, rank: 1 },
      { code: "FR", heat: 32, rank: 1 },
    ]);
    expect(isCarried(c.components)).toBe(true);
  });

  it("uses the forecast of day n after two days without a signal", () => {
    expect(carriedTrend(DAY, cand(trend("A", "a"), { day: "2026-12-04" }))!.heat).toBe(51);
  });

  it("never carries a trend that expires today or older than 3 days", () => {
    expect(carriedTrend(DAY, cand(trend("A", "a"), {}, "2026-12-06T08:00:00Z"))).toBeNull();
    expect(carriedTrend(DAY, cand(trend("A", "a"), { day: "2026-12-02" }))).toBeNull();
    expect(carriedTrend(DAY, cand(trend("A", "a"), { day: DAY }))).toBeNull();
  });
});

describe("mergeCarried", () => {
  const results: SourceResult[] = [{ source: "wikipedia", ok: true, ms: 1, items: [{ source: "wikipedia", raw: "x", key: "fortnite", country: null, rank: 1, value: 1 }] }];
  const today = scoreDay({ accepted: [trend("Fortnite", "fortnite", { category: "gaming" })], results, prev: new Map(), yesterdayGoogle: [] }).published;

  it("adds unexpired trends, re-ranks by heat and keeps one top", () => {
    const out = mergeCarried(DAY, today, [cand(trend("Spotify Wrapped", "spotify wrapped")), cand(trend("Cyber Monday", "cyber monday"), { forecast: [50, 10, 5, 2, 1] })]);
    expect(out.map((o) => o.trend.topic_key)).toContain("spotify wrapped");
    expect(out.map((o) => o.rank)).toEqual(out.map((_, i) => i + 1));
    expect(out.filter((o) => o.isTop)).toHaveLength(1);
    expect([...out].sort((a, b) => b.heat - a.heat).map((o) => o.trend.topic_key)).toEqual(out.map((o) => o.trend.topic_key));
  });

  it("prefers today's measure, skips excluded or maker_fit 0 trends", () => {
    const out = mergeCarried(DAY, today, [cand(trend("Fortnite", "fortnite")), cand(trend("Gossip", "gossip", { maker_fit: 0 })), cand(trend("Refused", "refused"))], new Set(["refused"]));
    expect(out).toHaveLength(1);
    expect(isCarried(out[0].components)).toBe(false);
  });

  it("keeps the sport cap", () => {
    const sport = (k: string) => cand(trend(k, k, { category: "sport" }));
    const out = mergeCarried(DAY, today, [sport("s1"), sport("s2"), sport("s3")]);
    expect(out.filter((o) => o.trend.category === "sport")).toHaveLength(2);
  });
});
