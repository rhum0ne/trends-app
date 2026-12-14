// Pages « What to post today » (/today) et « Trending topics this week » (/this-week) : choix et phrases.
// Fonctions pures, testées. Aucune IA (docs/pages.md) : choix déterministes, textes par gabarit, à partir des
// seules données calculées (chaleur, historique, prévision) et de l'analyse déjà publiée de chaque tendance.

import type { Angle, Category, TrendView } from "@/lib/types";
import { CATEGORY_LABEL, addDays, trendName } from "@/lib/format";

// ─── Statut d'une tendance ─────────────────────────────────────────────────

export type TrendStatus = "rising" | "peaked" | "fading";

/** Écart (en degrés) sous lequel la chaleur est jugée stable d'un jour à l'autre. */
export const STEADY_DELTA = 2;
/** Au sommet : à 85 % au moins de la chaleur maximale des 7 derniers jours. */
export const PEAK_SHARE = 0.85;

/**
 * Statut du jour : rising (nouvelle ou en hausse de plus de 2°), peaked (stable, près de son maximum sur 7 jours),
 * fading (en baisse, loin de son maximum, ou déjà sous 60° selon la prévision).
 */
export function trendStatus(t: Pick<TrendView, "heat" | "heat_change" | "is_new" | "history" | "cools_in_days" | "cooled">): TrendStatus {
  if (t.cooled || t.cools_in_days === 0) return "fading";
  if (t.is_new || t.heat_change > STEADY_DELTA) return "rising";
  const max = Math.max(t.heat, ...t.history.map((h) => h.heat));
  if (t.heat_change >= -STEADY_DELTA && t.heat >= PEAK_SHARE * max) return "peaked";
  return "fading";
}

export const STATUS_LABEL: Record<TrendStatus, string> = { rising: "Rising", peaked: "Peaked", fading: "Fading" };

// ─── /today : les 5 du jour ────────────────────────────────────────────────

export const TODAY_PICKS = 5;

/**
 * « Postable » : en montée ou au sommet, sûre pour une marque, pas encore expirée. Une tendance en fin de vie
 * (fading, ou sous 60° dès aujourd'hui) n'est pas proposée : il est trop tard pour un post.
 */
export function isPostable(t: TrendView, now: Date = new Date()): boolean {
  if (!t.brand_safe) return false;
  if (Date.parse(t.expires_at) <= now.getTime()) return false;
  return trendStatus(t) !== "fading";
}

/** Les 5 tendances postables les plus chaudes (chaleur mondiale, ou du pays si `heatOf` est donné). */
export function pickToday(views: TrendView[], opts: { now?: Date; heatOf?: (t: TrendView) => number; limit?: number } = {}): TrendView[] {
  const heat = opts.heatOf ?? ((t: TrendView) => t.heat);
  return views
    .filter((t) => isPostable(t, opts.now))
    .sort((a, b) => heat(b) - heat(a) || a.rank - b.rank)
    .slice(0, opts.limit ?? TODAY_PICKS);
}

/** Phrase d'en-tête de /today. `where` : « in France » pour une variante pays. */
export function todayIntro(count: number, where?: string): string {
  const place = where ? ` ${where}` : "";
  if (count === 0) return `Nothing is rising${place} right now: every topic on today's forecast is already cooling. Check back tomorrow.`;
  if (count === 1) return `1 topic is hot${place} right now and still has room for your post.`;
  return `${count} topics are hot${place} right now and still have room for your post.`;
}

/**
 * Fenêtre restante, en toutes lettres : « Still rising, about 3 days left ». Les jours restants sont ceux avant que
 * la prévision passe sous 60° (`cools_in_days`), jamais une durée inventée.
 */
export function windowPhrase(t: Pick<TrendView, "heat" | "heat_change" | "is_new" | "history" | "cools_in_days" | "cooled">): string {
  const status = trendStatus(t);
  const lead = status === "rising" ? "Still rising" : status === "peaked" ? "At its peak" : "Cooling";
  const d = t.cools_in_days;
  if (status === "fading") return `${lead}, the window is closing`;
  if (d === null) return `${lead}, at least 2 weeks left`;
  if (d <= 1) return `${lead}, post today`;
  return `${lead}, about ${d} days left`;
}

/** L'accroche d'une tendance : le titre de sa première idée de post, sinon son « why ». */
export function hook(t: Pick<TrendView, "angles" | "why">): string {
  return t.angles[0]?.title?.trim() || t.why;
}

// ─── Angles par type de produit ────────────────────────────────────────────

export const SEGMENTS = [
  { id: "saas", label: "SaaS" },
  { id: "app", label: "App" },
  { id: "game", label: "Game" },
  { id: "shop", label: "Shop" },
] as const;
export type SegmentId = (typeof SEGMENTS)[number]["id"];

export interface SegmentAngle {
  segment: SegmentId;
  label: string;
  /** Conseil par gabarit, propre au type de produit. */
  tip: string;
  /** Idée de post de l'analyse publiée qui sert de point de départ (tournante), ou null. */
  angle: Angle | null;
}

const SEGMENT_TIP: Record<SegmentId, (name: string) => string> = {
  saas: (n) => `Tie ${n} to a task your users already do, and show what it looks like in your product this week.`,
  app: (n) => `Show one real moment of your app while ${n} is on everyone's mind: one screen, one line.`,
  game: (n) => `Talk to players who follow ${n}: a nod in your devlog or a short clip, with your own art only.`,
  shop: (n) => `Pick the product that fits the ${n} mood and shoot it yourself, with no ${n} branding.`,
};

/**
 * Un angle par type de produit (SaaS, app, jeu, boutique) : un conseil par gabarit et, comme point de départ,
 * une des idées de post de l'analyse (la 1re pour SaaS, la 2e pour l'app…, en boucle).
 */
export function segmentAngles(t: Pick<TrendView, "topic" | "title" | "angles">): SegmentAngle[] {
  const name = trendName(t);
  return SEGMENTS.map((s, i) => ({
    segment: s.id,
    label: s.label,
    tip: SEGMENT_TIP[s.id](name),
    angle: t.angles.length ? t.angles[i % t.angles.length] : null,
  }));
}

/** Les 3 étapes fixes de « How to turn a trend into a post ». */
export const POST_STEPS = [
  { title: "Pick one that fits", text: "Choose a topic your audience already cares about. If you have to force the link, skip it." },
  { title: "Bring your own angle", text: "Talk about the moment, not the brand: what your product, your team or your users see in it." },
  { title: "Post inside the window", text: "Rising topics reward speed. Post while there are still days left, not once it has cooled." },
] as const;

// ─── Semaines ISO ──────────────────────────────────────────────────────────

export interface IsoWeek {
  year: number;
  week: number;
}

/** Semaine ISO 8601 d'un jour (YYYY-MM-DD) : semaines du lundi au dimanche, la 1re contient le premier jeudi. */
export function isoWeek(day: string): IsoWeek {
  const d = new Date(`${day}T00:00:00Z`);
  const dow = d.getUTCDay() || 7; // lundi = 1 … dimanche = 7
  d.setUTCDate(d.getUTCDate() + 4 - dow); // le jeudi de la semaine
  const year = d.getUTCFullYear();
  const jan1 = Date.UTC(year, 0, 1);
  const week = Math.floor((d.getTime() - jan1) / 86_400_000 / 7) + 1;
  return { year, week };
}

/** Lundi (YYYY-MM-DD) de la semaine ISO. */
export function isoWeekStart({ year, week }: IsoWeek): string {
  const jan4 = new Date(Date.UTC(year, 0, 4));
  const dow = jan4.getUTCDay() || 7;
  const mondayW1 = Date.UTC(year, 0, 4 - dow + 1);
  return new Date(mondayW1 + (week - 1) * 7 * 86_400_000).toISOString().slice(0, 10);
}

/** Nombre de semaines ISO de l'année (52 ou 53). */
export function isoWeeksInYear(year: number): number {
  return isoWeek(`${year}-12-28`).week;
}

/** Les 7 jours (lundi → dimanche) d'une semaine ISO. */
export function weekDays(w: IsoWeek): string[] {
  const start = isoWeekStart(w);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

/** « 2026-w50 » : l'adresse d'une semaine. */
export function weekSlug({ year, week }: IsoWeek): string {
  return `${year}-w${String(week).padStart(2, "0")}`;
}

/** Lit « 2026-w50 » ; null si invalide (semaine 0, 54, semaine 53 d'une année qui n'en a que 52…). */
export function parseWeekSlug(slug: string): IsoWeek | null {
  const m = /^(\d{4})-w(\d{2})$/.exec(slug);
  if (!m) return null;
  const year = Number(m[1]);
  const week = Number(m[2]);
  if (year < 2000 || week < 1 || week > isoWeeksInYear(year)) return null;
  return { year, week };
}

export function prevWeek(w: IsoWeek): IsoWeek {
  return isoWeek(addDays(isoWeekStart(w), -7));
}

export function nextWeek(w: IsoWeek): IsoWeek {
  return isoWeek(addDays(isoWeekStart(w), 7));
}

export function sameWeek(a: IsoWeek, b: IsoWeek): boolean {
  return a.year === b.year && a.week === b.week;
}

/** Comparaison de deux semaines (négatif si a est avant b). */
export function compareWeeks(a: IsoWeek, b: IsoWeek): number {
  return a.year - b.year || a.week - b.week;
}

// ─── /this-week : classement de la semaine ISO ─────────────────────────────

export const WEEK_PICKS = 10;

export interface WeekHeatRow {
  trend_id: string;
  day: string;
  heat: number;
}

export interface WeekRank {
  trendId: string;
  /** Chaleur cumulée sur les jours de la semaine. */
  total: number;
  /** Chaleur de chaque jour, lundi → dimanche ; null = pas de mesure (jour à venir ou tendance absente). */
  days: (number | null)[];
  /** Plus forte chaleur de la semaine. */
  peak: number;
}

/**
 * Classement de la semaine : chaleur cumulée sur les jours de la semaine (un jour sans mesure compte 0),
 * puis chaleur maximale, puis identifiant (ordre stable).
 */
export function rankWeek(rows: WeekHeatRow[], days: string[], limit = WEEK_PICKS): WeekRank[] {
  const idx = new Map(days.map((d, i) => [d, i]));
  const by = new Map<string, (number | null)[]>();
  for (const r of rows) {
    const i = idx.get(r.day);
    if (i === undefined) continue;
    const list = by.get(r.trend_id) ?? days.map(() => null);
    list[i] = r.heat;
    by.set(r.trend_id, list);
  }
  return [...by.entries()]
    .map(([trendId, list]) => {
      const vals = list.filter((v): v is number => v !== null);
      return { trendId, days: list, total: vals.reduce((a, b) => a + b, 0), peak: vals.length ? Math.max(...vals) : 0 };
    })
    .filter((r) => r.total > 0)
    .sort((a, b) => b.total - a.total || b.peak - a.peak || a.trendId.localeCompare(b.trendId))
    .slice(0, limit);
}

/**
 * Statut d'une tendance sur la semaine, d'après sa courbe : `lastDay` est l'indice du dernier jour mesuré de la
 * semaine (aujourd'hui pour la semaine en cours, dimanche pour une semaine passée).
 */
export function weekStatus(days: (number | null)[], lastDay: number): TrendStatus {
  const last = days[lastDay] ?? null;
  if (last === null || last === 0) return "fading";
  const vals = days.slice(0, lastDay + 1).filter((v): v is number => v !== null);
  const max = Math.max(...vals);
  const prev = days.slice(0, lastDay).filter((v): v is number => v !== null).at(-1) ?? null;
  if (prev === null || last > prev + STEADY_DELTA) return last >= max ? "rising" : "peaked";
  if (last >= PEAK_SHARE * max && last >= prev - STEADY_DELTA) return "peaked";
  return "fading";
}

function label(c: string): string {
  return CATEGORY_LABEL[c] ?? c;
}

/**
 * Résumé de la semaine par gabarit : « Gaming led the week, tech came second. Hottest: GTA VI at 94°. »
 * Catégories classées par chaleur cumulée de leurs tendances ; seuls des chiffres de la page.
 */
export function weekSummary(entries: { category: Category | string; total: number; peak: number; name: string }[], current: boolean): string {
  if (entries.length === 0) return current ? "Nothing has heated up yet this week." : "Nothing heated up that week.";
  const totals = new Map<string, number>();
  for (const e of entries) totals.set(e.category, (totals.get(e.category) ?? 0) + e.total);
  const cats = [...totals.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([c]) => c);
  const verb = current ? "leads" : "led";
  const first =
    cats.length === 1
      ? `${label(cats[0])} ${verb} the week on its own.`
      : `${label(cats[0])} ${verb} the week, ${label(cats[1]).toLowerCase()} ${current ? "comes" : "came"} second.`;
  const hottest = [...entries].sort((a, b) => b.peak - a.peak)[0];
  return `${first} Hottest: ${hottest.name} at ${hottest.peak}°.`;
}

/** Libellé d'une semaine : « Dec 7 – 13, 2026 » ou « Dec 28, 2026 – Jan 3, 2027 ». */
export function weekRangeLabel(w: IsoWeek): string {
  const days = weekDays(w);
  const a = new Date(`${days[0]}T12:00:00Z`);
  const b = new Date(`${days[6]}T12:00:00Z`);
  const md = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  if (a.getUTCFullYear() !== b.getUTCFullYear()) return `${md(a)}, ${a.getUTCFullYear()} – ${md(b)}, ${b.getUTCFullYear()}`;
  if (a.getUTCMonth() === b.getUTCMonth()) return `${md(a)} – ${b.getUTCDate()}, ${b.getUTCFullYear()}`;
  return `${md(a)} – ${md(b)}, ${b.getUTCFullYear()}`;
}

/** Mention de fraîcheur quand la journée affichée n'est pas aujourd'hui : « Updated yesterday » ou « Updated Dec 12 ». */
export function updatedLabel(day: string, today: string, formatted: string): string | null {
  if (day === today) return null;
  if (day === addDays(today, -1)) return "Updated yesterday";
  return `Updated ${formatted}`;
}
