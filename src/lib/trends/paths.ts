// Adresses publiques des tendances et des catégories (docs/pages.md § Adresses). Seul endroit qui les construit.

import { CATEGORIES, type Category } from "@/lib/types";
import { SITE_URL } from "@/lib/links";

export const TRENDS_BASE = "/trends";

export function isCategory(value: string): value is Category {
  return (CATEGORIES as readonly string[]).includes(value);
}

/** /trends/{catégorie} */
export function categoryPath(category: string): string {
  return `${TRENDS_BASE}/${encodeURIComponent(category)}`;
}

/**
 * /trends/{catégorie de l'adresse}/{slug}. La catégorie de l'adresse est figée à la première publication
 * (`url_category`) ; sans elle, la catégorie actuelle.
 */
export function trendPath(t: { slug: string; url_category?: string | null; category: string }): string {
  return `${categoryPath(t.url_category || t.category)}/${encodeURIComponent(t.slug)}`;
}

export function absoluteUrl(path: string): string {
  return `${SITE_URL}${path}`;
}

/** Retrouve le slug dans un lien de tendance, nouveau (/trends/{cat}/{slug}) ou ancien (/t/{slug}). */
export function slugFromTrendLink(input: string): string | null {
  const m = input.match(/\/trends\/[a-z]+\/([a-z0-9-]+)/i) ?? input.match(/\/t\/([a-z0-9-]+)/i);
  return m ? m[1].toLowerCase() : null;
}
