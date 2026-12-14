import { describe, expect, it } from "vitest";
import type { TrendView } from "@/lib/types";
import {
  hook,
  isoWeek,
  isoWeekStart,
  isPostable,
  parseWeekSlug,
  pickToday,
  prevWeek,
  rankWeek,
  segmentAngles,
  todayIntro,
  trendStatus,
  updatedLabel,
  weekDays,
  weekRangeLabel,
  weekSlug,
  weekStatus,
  weekSummary,
  windowPhrase,
} from "./editorial";

const NOW = new Date("2026-12-14T10:00:00Z");
const FUTURE = "2026-12-20T08:00:00Z";

function hist(values: number[]): { day: string; heat: number }[] {
  return values.map((heat, i) => ({ day: `2026-12-${String(8 + i).padStart(2, "0")}`, heat }));
}

const view = (slug: string, over: Partial<TrendView> = {}): TrendView =>
  ({
    id: slug,
    slug,
    topic: `Topic ${slug}`,
    title: slug,
    category: "tech",
    why: `Why ${slug}.`,
    heat: 70,
    heat_change: 5,
    is_new: false,
    rank: 1,
    brand_safe: true,
    expires_at: FUTURE,
    cooled: false,
    cools_in_days: 3,
    history: hist([10, 20, 30, 40, 50, 65, 70]),
    angles: [
      { tag: "Focus", title: "First angle", example: "Ex 1", fits: "X" },
      { tag: "Craft", title: "Second angle", example: "Ex 2", fits: "LinkedIn" },
    ],
    countries: [],
    ...over,
  }) as TrendView;

describe("trendStatus", () => {
  it("rising when new or up by more than 2°", () => {
    expect(trendStatus(view("a", { is_new: true, heat_change: 0 }))).toBe("rising");
    expect(trendStatus(view("a", { heat_change: 3 }))).toBe("rising");
  });
  it("peaked when steady near its 7-day max", () => {
    expect(trendStatus(view("a", { heat: 88, heat_change: -1, history: hist([60, 80, 90, 89, 88]) }))).toBe("peaked");
  });
  it("fading when it drops, sits far below its max, or already cools", () => {
    expect(trendStatus(view("a", { heat: 70, heat_change: -10, history: hist([90, 80, 70]) }))).toBe("fading");
    expect(trendStatus(view("a", { heat: 60, heat_change: 0, history: hist([95, 60, 60]) }))).toBe("fading");
    expect(trendStatus(view("a", { cools_in_days: 0 }))).toBe("fading");
  });
});

describe("pickToday", () => {
  it("keeps the 5 hottest postable trends and leaves out the ones at the end of their life", () => {
    const list = [
      view("fading", { heat: 99, heat_change: -15, history: hist([99, 99, 99]) }),
      view("cooling-now", { heat: 98, cools_in_days: 0 }),
      view("expired", { heat: 97, expires_at: "2026-12-13T08:00:00Z" }),
      view("unsafe", { heat: 96, brand_safe: false }),
      ...["a", "b", "c", "d", "e", "f"].map((s, i) => view(s, { heat: 80 - i })),
    ];
    expect(pickToday(list, { now: NOW }).map((t) => t.slug)).toEqual(["a", "b", "c", "d", "e"]);
    expect(isPostable(list[0], NOW)).toBe(false);
  });
  it("sorts by country heat for a country page", () => {
    const a = view("a", { heat: 90, countries: [{ code: "FR", heat: 50, rank: 3 }] });
    const b = view("b", { heat: 60, countries: [{ code: "FR", heat: 80, rank: 1 }] });
    const heatOf = (t: TrendView) => t.countries.find((c) => c.code === "FR")?.heat ?? 0;
    expect(pickToday([a, b], { now: NOW, heatOf }).map((t) => t.slug)).toEqual(["b", "a"]);
  });
});

describe("generated sentences", () => {
  it("todayIntro is never empty and agrees with the count", () => {
    expect(todayIntro(3)).toBe("3 topics are hot right now and still have room for your post.");
    expect(todayIntro(1, "in France")).toBe("1 topic is hot in France right now and still has room for your post.");
    expect(todayIntro(0)).toMatch(/^Nothing is rising/);
  });

  it("windowPhrase only uses the computed cooling day", () => {
    expect(windowPhrase(view("a", { cools_in_days: 3 }))).toBe("Still rising, about 3 days left");
    expect(windowPhrase(view("a", { cools_in_days: 1 }))).toBe("Still rising, post today");
    expect(windowPhrase(view("a", { cools_in_days: null }))).toBe("Still rising, at least 2 weeks left");
    expect(windowPhrase(view("a", { heat: 88, heat_change: 0, history: hist([88]), cools_in_days: 2 }))).toBe("At its peak, about 2 days left");
  });

  it("hook is the first post idea, or the why", () => {
    expect(hook(view("a"))).toBe("First angle");
    expect(hook(view("a", { angles: [] }))).toBe("Why a.");
  });

  it("segmentAngles gives one filled angle per product type, rotating the published ideas", () => {
    const out = segmentAngles(view("a"));
    expect(out.map((s) => s.segment)).toEqual(["saas", "app", "game", "shop"]);
    expect(out.map((s) => s.angle?.title)).toEqual(["First angle", "Second angle", "First angle", "Second angle"]);
    for (const s of out) {
      expect(s.tip).toContain("Topic a");
      expect(s.tip).not.toMatch(/undefined|null|\{|\}/);
      expect(s.tip).not.toMatch(/\d/);
    }
    expect(segmentAngles(view("b", { angles: [] }))[0].angle).toBeNull();
  });

  it("weekSummary names the two leading categories and only real numbers", () => {
    const s = weekSummary(
      [
        { category: "gaming", total: 400, peak: 94, name: "GTA VI" },
        { category: "tech", total: 300, peak: 80, name: "M5" },
        { category: "gaming", total: 100, peak: 60, name: "Other" },
      ],
      false,
    );
    expect(s).toBe("Gaming led the week, tech came second. Hottest: GTA VI at 94°.");
    expect(weekSummary([{ category: "ai", total: 10, peak: 10, name: "X" }], true)).toBe("AI leads the week on its own. Hottest: X at 10°.");
    expect(weekSummary([], true)).toBe("Nothing has heated up yet this week.");
  });

  it("updatedLabel says yesterday or the date, nothing for today", () => {
    expect(updatedLabel("2026-12-14", "2026-12-14", "Dec 14")).toBeNull();
    expect(updatedLabel("2026-12-13", "2026-12-14", "Dec 13")).toBe("Updated yesterday");
    expect(updatedLabel("2026-12-11", "2026-12-14", "Dec 11")).toBe("Updated Dec 11");
  });
});

describe("ISO weeks", () => {
  it("computes week numbers across year boundaries", () => {
    expect(isoWeek("2026-12-14")).toEqual({ year: 2026, week: 51 });
    expect(isoWeek("2026-01-01")).toEqual({ year: 2026, week: 1 });
    expect(isoWeek("2027-01-01")).toEqual({ year: 2026, week: 53 });
    expect(isoWeek("2021-01-03")).toEqual({ year: 2020, week: 53 });
  });
  it("round-trips start days and slugs", () => {
    expect(isoWeekStart({ year: 2026, week: 51 })).toBe("2026-12-14");
    expect(weekDays({ year: 2026, week: 51 }).at(-1)).toBe("2026-12-20");
    expect(weekSlug({ year: 2026, week: 5 })).toBe("2026-w05");
    expect(parseWeekSlug("2026-w05")).toEqual({ year: 2026, week: 5 });
    expect(parseWeekSlug("2026-w53")).toEqual({ year: 2026, week: 53 });
    expect(parseWeekSlug("2025-w53")).toBeNull();
    expect(parseWeekSlug("2026-w00")).toBeNull();
    expect(parseWeekSlug("2026-W05")).toBeNull();
    expect(prevWeek({ year: 2027, week: 1 })).toEqual({ year: 2026, week: 53 });
    expect(weekRangeLabel({ year: 2026, week: 51 })).toBe("Dec 14 – 20, 2026");
    expect(weekRangeLabel({ year: 2026, week: 53 })).toBe("Dec 28, 2026 – Jan 3, 2027");
  });
});

describe("rankWeek", () => {
  const days = weekDays({ year: 2026, week: 50 });
  it("ranks by cumulative heat, missing days count 0, ignores other weeks", () => {
    const rows = [
      { trend_id: "a", day: days[0], heat: 90 },
      { trend_id: "a", day: days[1], heat: 40 },
      { trend_id: "b", day: days[2], heat: 70 },
      { trend_id: "b", day: days[3], heat: 70 },
      { trend_id: "c", day: days[4], heat: 95 },
      { trend_id: "a", day: "2026-12-20", heat: 100 },
    ];
    const out = rankWeek(rows, days);
    expect(out.map((r) => r.trendId)).toEqual(["b", "a", "c"]);
    expect(out[1]).toMatchObject({ total: 130, peak: 90 });
    expect(out[1].days).toEqual([90, 40, null, null, null, null, null]);
    expect(rankWeek(rows, days, 1)).toHaveLength(1);
  });
  it("breaks ties by peak heat", () => {
    const out = rankWeek(
      [
        { trend_id: "x", day: days[0], heat: 50 },
        { trend_id: "x", day: days[1], heat: 50 },
        { trend_id: "y", day: days[0], heat: 100 },
      ],
      days,
    );
    expect(out.map((r) => r.trendId)).toEqual(["y", "x"]);
  });
});

describe("weekStatus", () => {
  it("reads rising, peaked and fading from the curve", () => {
    expect(weekStatus([20, 40, 60, null, null, null, null], 2)).toBe("rising");
    expect(weekStatus([60, 90, 88, null, null, null, null], 2)).toBe("peaked");
    expect(weekStatus([90, 70, 50, null, null, null, null], 2)).toBe("fading");
    expect(weekStatus([90, 70, null, null, null, null, null], 2)).toBe("fading");
    expect(weekStatus([null, null, 55, null, null, null, null], 2)).toBe("rising");
  });
});
