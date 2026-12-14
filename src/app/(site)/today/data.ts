// Lecture des données de /today et /today/{pays} (docs/pages.md § /today). Mêmes fonctions que l'accueil et l'API,
// donc même cache (10 min, tag « trends » invalidé juste après chaque analyse).

import { formatDay, parisToday } from "@/lib/format";
import { countryDataDays, getCountries, getDailyTrends, getLatestDay } from "@/lib/trends/queries";
import { pickToday, todayIntro, updatedLabel } from "@/lib/trends/editorial";
import type { TrendView } from "@/lib/types";
import { countryName } from "@/lib/format";

export interface TodayData {
  day: string;
  dateLabel: string;
  updated: string | null;
  intro: string;
  picks: TrendView[];
}

export function longDate(day: string): string {
  return formatDay(day, { month: "short", day: "numeric", year: "numeric" });
}

/** Date du titre : celle des données affichées (la veille si l'analyse du jour n'est pas encore passée). */
export async function titleDate(): Promise<string> {
  return longDate((await getLatestDay().catch(() => null)) ?? parisToday());
}

/**
 * Les 5 tendances encore postables (monde, ou pays `cc`). Sans aucune postable, les 3 plus chaudes sûres pour une
 * marque, avec une phrase qui le dit : jamais de page vide. null : aucune donnée (ou aucune pour ce pays).
 */
export async function loadToday(cc?: string): Promise<TodayData | null> {
  const { day, trends } = await getDailyTrends(cc ? { country: cc } : {});
  if (!day || trends.length === 0) return null;
  const heatOf = cc ? (t: TrendView) => t.countries.find((c) => c.code === cc)?.heat ?? 0 : undefined;
  let picks = pickToday(trends, { heatOf });
  const none = picks.length === 0;
  if (none) picks = trends.filter((t) => t.brand_safe).slice(0, 3);
  if (picks.length === 0) return null;
  return {
    day,
    dateLabel: longDate(day),
    updated: updatedLabel(day, parisToday(), formatDay(day)),
    intro: todayIntro(none ? 0 : picks.length, cc ? `in ${countryName(cc)}` : undefined),
    picks,
  };
}

/** Pays qui ont une variante /today/{pays} aujourd'hui : au moins une tendance publiée, les plus chauds d'abord. */
export async function todayCountries(limit?: number): Promise<string[]> {
  const { countries } = await getCountries();
  const codes = countries.filter((c) => c.trend).map((c) => c.code);
  return limit ? codes.slice(0, limit) : codes;
}

/** Une variante pays est indexable avec la même règle que /c/{pays} : 7 jours de données. */
export async function countryIndexable(cc: string): Promise<boolean> {
  return (await countryDataDays(cc)) >= 7;
}
