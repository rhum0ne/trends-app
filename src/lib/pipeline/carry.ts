// Report des tendances encore valides (CLAUDE.md § 5.6, docs/heat.md § Report) : une tendance publiée
// un jour précédent reste dans « today » jusqu'à son expiration, même si aucune source ne la cite ce matin.
// Sa chaleur suit la prévision faite le dernier jour où elle a été mesurée. Pur, sans I/O, testé.

import type { CheckedTrend } from "@/lib/ai/checks";
import { addDays, daysBetween, parisToday } from "@/lib/format";
import { computeOutlook, rankByHeat, MAX_PUBLISHED, type HeatComponents } from "@/lib/heat";
import { pickTop, selectForMakers, type ScoredTrend } from "./score";

/** Une tendance n'est reportée que si elle a été mesurée ces 3 derniers jours. */
export const CARRY_WITHIN_DAYS = 3;

export interface CarryCandidate {
  trend: CheckedTrend;
  /** Instant d'expiration actuel de la tendance. */
  expires_at: string;
  /** Sa dernière journée mesurée (avant aujourd'hui). */
  last: {
    day: string;
    heat: number;
    forecast: number[];
    components: HeatComponents & { countries?: number; tracked?: number };
    source_count: number;
    top3_countries: number;
    countries: { code: string; heat: number }[];
  };
  /** Chaleur de la veille de cette dernière journée (prévision). */
  prevHeat: number | null;
}

/** Une tendance reportée : chaleur tirée de sa prévision, marquée `carried` dans ses composantes. */
export function carriedTrend(day: string, c: CarryCandidate): ScoredTrend | null {
  const n = daysBetween(c.last.day, day);
  if (n < 1 || n > CARRY_WITHIN_DAYS) return null;
  // Expire aujourd'hui ou avant : jamais reportée (elle sortirait de « today » à 09:00)
  if (parisToday(new Date(c.expires_at)) <= day) return null;
  const heat = c.last.forecast[n] ?? c.last.forecast[c.last.forecast.length - 1] ?? 0;
  if (heat <= 0) return null;
  const ratio = c.last.heat > 0 ? heat / c.last.heat : 0;
  const hPrev = n === 1 ? c.last.heat : (c.last.forecast[n - 1] ?? null);
  const hPrev2 = n === 1 ? c.prevHeat : n === 2 ? c.last.heat : (c.last.forecast[n - 2] ?? null);
  const outlook = computeOutlook({ h0: heat, hPrev, hPrev2, lifespan: c.trend.lifespan });
  return {
    trend: c.trend,
    heat,
    components: { ...c.last.components, countries: c.last.components.countries ?? c.last.countries.length, tracked: c.last.components.tracked ?? 0, carried: true } as ScoredTrend["components"],
    sourceCount: c.last.source_count,
    sources: [],
    countryRanks: {},
    isNew: false,
    outlook,
    rank: 0,
    isTop: false,
    heatChange: heat - (hPrev ?? heat),
    countries: c.last.countries.map((x) => ({ code: x.code, heat: Math.max(1, Math.round(x.heat * ratio)), rank: 1 })),
    top3Countries: c.last.top3_countries,
  };
}

/** Une ligne de `trend_days` reportée (sa chaleur ne se recalcule pas avec les sources). */
export function isCarried(components: unknown): boolean {
  return Boolean(components && typeof components === "object" && (components as { carried?: unknown }).carried === true);
}

/**
 * Ajoute aux tendances confirmées aujourd'hui les tendances encore valides des jours précédents, puis refait
 * la sélection (10 au plus, sport plafonné, jamais une note 0), le rang, la tendance du jour et les rangs par pays.
 * Une tendance confirmée aujourd'hui l'emporte toujours sur son report.
 */
export function mergeCarried(day: string, published: ScoredTrend[], candidates: CarryCandidate[], exclude: Set<string> = new Set()): ScoredTrend[] {
  const taken = new Set(published.map((p) => p.trend.topic_key));
  const carried = candidates
    .filter((c) => !taken.has(c.trend.topic_key) && !exclude.has(c.trend.topic_key) && c.trend.maker_fit !== 0 && c.last.day >= addDays(day, -CARRY_WITHIN_DAYS))
    .map((c) => carriedTrend(day, c))
    .filter((x): x is ScoredTrend => x !== null);
  if (carried.length === 0) return published;
  const ranked = selectForMakers(
    rankByHeat([...published, ...carried].map((s) => ({ ...s, key: s.trend.topic_key }))),
    (r) => r.trend,
    MAX_PUBLISHED,
  ).map((r, i) => ({ ...r, rank: i + 1 }));
  const top = pickTop(ranked, (r) => r.trend);
  // Rangs par pays, parmi les tendances retenues
  const perCountry = new Map<string, { idx: number; heat: number }[]>();
  ranked.forEach((r, idx) => r.countries.forEach((c) => perCountry.set(c.code, [...(perCountry.get(c.code) ?? []), { idx, heat: c.heat }])));
  const countryRank = new Map<string, number>();
  for (const [code, list] of perCountry) list.sort((a, b) => b.heat - a.heat || a.idx - b.idx).forEach((e, i) => countryRank.set(`${code}|${e.idx}`, i + 1));
  return ranked.map(({ key: _key, ...r }, idx) => {
    void _key;
    return {
      ...r,
      isTop: top ? r.trend.topic_key === top.trend.topic_key : false,
      countries: r.countries.map((c) => ({ ...c, rank: countryRank.get(`${c.code}|${idx}`) ?? 1 })),
    };
  });
}
