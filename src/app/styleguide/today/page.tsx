import type { Metadata } from "next";
import { TodayView } from "@/components/site/TodayView";
import { WeekView } from "@/components/site/WeekView";
import { EXAMPLE_TRENDS } from "@/lib/examples";
import { pickToday, todayIntro, weekSummary } from "@/lib/trends/editorial";
import { trendName } from "@/lib/format";
import type { IsoWeekEntry } from "@/lib/trends/queries";

// /today et /this-week avec des données d'exemple, pour en valider le rendu sans base (comme /styleguide/admin).

export const metadata: Metadata = {
  title: "What to post today preview · Styleguide · trends°",
  robots: { index: false, follow: false },
};

const NOW = new Date("2026-11-22T10:00:00Z");

export default function TodayPreview() {
  const picks = pickToday(
    EXAMPLE_TRENDS.map((t) => ({ ...t, expires_at: "2026-11-30T08:00:00Z" })),
    { now: NOW },
  );
  const entries: IsoWeekEntry[] = EXAMPLE_TRENDS.map((t, i) => {
    const days = [...t.history.map((h) => h.heat), null, null, null, null].slice(2, 9).map((v) => (v === 0 ? null : v));
    const vals = days.filter((v): v is number => v !== null);
    return { view: t, rank: i + 1, total: vals.reduce((a, b) => a + b, 0), peak: Math.max(...vals), days: [...days.slice(0, 5), null, null] };
  });
  return (
    <>
      <p className="tr-wrap tr-example pt-6">Example data · preview of /today and /this-week</p>
      <TodayView dateLabel="Nov 22, 2026" updated={null} intro={todayIntro(picks.length)} picks={picks} countries={["US", "GB", "FR", "DE", "BR"]} />
      <WeekView
        week={{ year: 2026, week: 47 }}
        current
        entries={entries}
        lastIdx={4}
        summary={weekSummary(entries.map((e) => ({ category: e.view.category, total: e.total, peak: e.peak, name: trendName(e.view) })), true)}
        note={null}
        prev={{ year: 2026, week: 46 }}
        next={null}
        archive={[
          { year: 2026, week: 46 },
          { year: 2026, week: 45 },
        ]}
      />
    </>
  );
}
