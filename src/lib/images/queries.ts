// Requêtes de photos pour Pexels (docs/images.md § 1).
// Règle (docs/images.md § 0) : automatisé et légal. La licence Pexels couvre chaque photo, donc une
// requête peut nommer le sujet ; on refuse seulement ce qui demande un visuel officiel ou un mot écarté.

import type { Category } from "@/lib/types";
import { blockedWordSet } from "@/lib/blocklist";

/** Requête par défaut de chaque catégorie : une scène générique photographiable. */
export const CATEGORY_IMAGE_QUERY: Record<Category, string> = {
  gaming: "gaming night controller neon",
  tech: "laptop desk city night",
  ai: "laptop code bright office",
  entertainment: "cinema seats red light",
  sport: "stadium lights crowd night",
  culture: "museum crowd gallery light",
  business: "office skyline glass building",
  design: "designer sketchbook desk",
  lifestyle: "city street people walking",
  food: "restaurant kitchen chef plate",
  music: "concert crowd stage lights",
  other: "city lights night street",
};

/** Plusieurs requêtes sont rangées dans la même colonne `image_query`, de la meilleure à la moins bonne. */
export const IMAGE_QUERY_SEPARATOR = " | ";
export const MAX_IMAGE_QUERIES = 3;

/** Mots qui demandent un visuel officiel (jamais sous licence libre) : la requête est écartée. */
const OFFICIAL_VISUAL = new Set([
  "logo",
  "logos",
  "screenshot",
  "screenshots",
  "screencap",
  "cover",
  "poster",
  "artwork",
  "keyart",
  "character",
  "characters",
  "mascot",
  "official",
  "gameplay",
  "trailer",
  "fanart",
  "wallpaper",
  "render",
]);

export interface ImageQueryCheck {
  ok: boolean;
  query: string;
  reason?: string;
}

/** Minuscules, sans accents ni ponctuation (pas d'alias : la requête doit rester telle que l'IA l'a pensée). */
function cleanQuery(raw: string): string {
  return (raw ?? "")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/['’`]/g, "")
    .replace(/[^\p{L}\p{N}-]+/gu, " ")
    .trim()
    .replace(/\s+/g, " ");
}

/**
 * checkImageQuery : une requête, 2 à 6 mots en lettres latines ou chiffres, aucun mot du blocklist,
 * aucun mot qui demande un visuel officiel. Le nom du sujet est permis.
 */
export function checkImageQuery(query: string): ImageQueryCheck {
  const q = cleanQuery(query);
  const fail = (reason: string): ImageQueryCheck => ({ ok: false, query: q, reason });
  if (!q) return fail("empty");
  if (!/^[a-z0-9][a-z0-9 -]*$/.test(q)) return fail("not plain english words");
  const words = q.split(" ");
  if (words.length < 2 || words.length > 6) return fail("word count");
  if (words.some((w) => OFFICIAL_VISUAL.has(w))) return fail("asks for an official visual");
  const blocked = blockedWordSet();
  if (words.some((w) => blocked.has(w))) return fail("blocked word");
  return { ok: true, query: q };
}

/**
 * checkImageQueries : la sortie de l'IA (une ou plusieurs requêtes séparées par « | »), contrôlée requête
 * par requête. Garde les 3 premières valides, sans doublon. Aucune valide → requête de la catégorie.
 */
export function checkImageQueries(raw: string, category: Category): { ok: boolean; query: string; reasons: string[] } {
  const reasons: string[] = [];
  const kept: string[] = [];
  for (const part of (raw ?? "").split("|")) {
    if (!part.trim()) continue;
    const c = checkImageQuery(part);
    if (!c.ok) reasons.push(`${c.reason}: ${c.query.slice(0, 40)}`);
    else if (!kept.includes(c.query)) kept.push(c.query);
  }
  if (!kept.length) return { ok: false, query: CATEGORY_IMAGE_QUERY[category] ?? CATEGORY_IMAGE_QUERY.other, reasons: reasons.length ? reasons : ["empty"] };
  return { ok: true, query: kept.slice(0, MAX_IMAGE_QUERIES).join(IMAGE_QUERY_SEPARATOR), reasons };
}

/** Requêtes rangées dans `trends.image_query` (une seule pour les tendances d'avant le 06/12/2026). */
export function parseImageQueries(stored: string | null | undefined): string[] {
  return (stored ?? "")
    .split("|")
    .map((q) => q.trim())
    .filter((q, i, a) => q && a.indexOf(q) === i)
    .slice(0, MAX_IMAGE_QUERIES);
}
