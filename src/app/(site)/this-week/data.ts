// Lecture des données de /this-week et des semaines passées (docs/pages.md § /this-week).

import { formatDay, parisToday, trendName } from "@/lib/format";
import { getFirstDay, getIsoWeekTrends, type IsoWeekEntry } from "@/lib/trends/queries";
import { compareWeeks, isoWeek, prevWeek, updatedLabel, weekDays, weekSummary, type IsoWeek } from "@/lib/trends/editorial";

export interface WeekData {
  entries: IsoWeekEntry[];
  lastIdx: number;
  summary: string;
  /** Dernière mise à jour des données de la semaine (sitemap). */
  updatedAt: string | null;
  /** Dernier jour mesuré de la semaine. */
  lastDay: string;
}

export function currentWeek(): IsoWeek {
  return isoWeek(parisToday());
}

/** Les 10 de la semaine `w` ; null sans données. */
export async function loadWeek(w: IsoWeek, current: boolean): Promise<WeekData | null> {
  const days = weekDays(w);
  const { entries, lastDay, updatedAt } = await getIsoWeekTrends(days);
  if (!entries.length || !lastDay) return null;
  const lastIdx = current ? Math.max(0, days.indexOf(lastDay)) : 6;
  const summary = weekSummary(
    entries.map((e) => ({ category: e.view.category, total: e.total, peak: e.peak, name: trendName(e.view) })),
    current,
  );
  return { entries, lastIdx, summary, updatedAt, lastDay };
}

export function freshness(lastDay: string): string | null {
  return updatedLabel(lastDay, parisToday(), formatDay(lastDay));
}

/** Première semaine avec des données, ou null. */
export async function firstWeek(): Promise<IsoWeek | null> {
  const first = await getFirstDay();
  return first ? isoWeek(first) : null;
}

/** Semaines passées (avant la semaine en cours), de la plus récente à la plus ancienne. */
export async function pastWeeks(): Promise<IsoWeek[]> {
  const first = await firstWeek();
  if (!first) return [];
  const out: IsoWeek[] = [];
  for (let w = prevWeek(currentWeek()); compareWeeks(w, first) >= 0; w = prevWeek(w)) out.push(w);
  return out;
}
