// Textes de diffusion du jour (docs/distribution.md) : Bluesky, Mastodon et Threads (envoyés automatiquement) et
// le kit à copier de /admin pour X, LinkedIn et Threads. Fonctions pures, testées. Vocabulaire météo, jamais « viral », pas d'emoji.

import { trendName } from "@/lib/format";
import { SITE_URL } from "@/lib/links";
import type { TrendView } from "@/lib/types";

export type SocialTrend = Pick<TrendView, "slug" | "path" | "topic" | "title" | "why" | "heat" | "angles" | "brand_safe">;
export type Network = "bluesky" | "mastodon" | "x" | "threads" | "linkedin";

/** Limites de longueur : graphèmes (Bluesky, Threads), caractères avec lien compté 23 (X, Mastodon). */
export const LIMITS: Record<Network, number> = { bluesky: 300, mastodon: 500, x: 280, threads: 500, linkedin: 1300 };

export function shareUrl(path: string, network: Network): string {
  return `${SITE_URL}${path}?utm_source=${network}&utm_medium=social`;
}

export function graphemes(s: string): number {
  return [...new Intl.Segmenter("en", { granularity: "grapheme" }).segment(s)].length;
}

/** Longueur comptée par le réseau : X et Mastodon comptent chaque lien pour 23 caractères. */
export function postLength(text: string, network: Network): number {
  if (network === "x" || network === "mastodon") return [...text.replace(/https?:\/\/\S+/g, "x".repeat(23))].length;
  return graphemes(text);
}

function clipWords(text: string, max: number): string {
  if (graphemes(text) <= max) return text;
  const words = text.split(" ");
  let out = "";
  for (const w of words) {
    const next = out ? `${out} ${w}` : w;
    if (graphemes(next) + 1 > max) break;
    out = next;
  }
  return `${out.replace(/[,;:.\-–]+$/, "")}…`;
}

export interface SocialPost {
  network: Network;
  text: string;
  url: string;
}

/**
 * Le post du jour pour un réseau. Du plus complet au plus court : sujet et chaleur, pourquoi, idée de post, lien ;
 * si c'est trop long, l'idée de post saute, puis le « pourquoi » est coupé au mot.
 */
export function buildPost(t: SocialTrend, network: Network, others: SocialTrend[] = []): SocialPost {
  const url = shareUrl(t.path, network);
  const name = trendName(t);
  const head = `Today's internet weather: ${name}, ${t.heat}°.`;
  const angle = t.angles[0];
  const care = t.brand_safe ? "" : "Handle with care before you post about it.";
  const idea = angle ? `Post idea for makers: ${angle.title}.` : "";
  const max = LIMITS[network];

  if (network === "linkedin") {
    const lines = [
      head,
      "",
      t.why,
      care,
      angle ? `\nOne way to post about it for your product (${angle.tag.toLowerCase()}):\n${angle.title}.\n"${angle.example}"` : "",
      others.length ? `\nAlso heating up: ${others.slice(0, 3).map((o) => `${trendName(o)} (${o.heat}°)`).join(", ")}.` : "",
      "",
      `Heat, forecast and ${t.angles.length > 1 ? `${t.angles.length} post angles` : "post angles"}: ${url}`,
    ];
    return { network, url, text: lines.filter((l, i, a) => !(l === "" && a[i - 1] === "")).join("\n").trim() };
  }

  const join = (...parts: string[]) => parts.filter(Boolean).join("\n\n");
  let text = join(head, t.why, care, idea, url);
  if (postLength(text, network) > max) text = join(head, t.why, care, url);
  if (postLength(text, network) > max) {
    // Place du « pourquoi » : le reste du post, moins le saut de paragraphe qui le précède (2 caractères)
    const room = max - postLength(join(head, care, url), network) - 2;
    text = join(head, clipWords(t.why, Math.max(10, room)), care, url);
  }
  return { network, url, text };
}

export function buildPostKit(trends: SocialTrend[], topSlug?: string): SocialPost[] {
  const top = trends.find((t) => t.slug === topSlug) ?? trends[0];
  if (!top) return [];
  const others = trends.filter((t) => t.slug !== top.slug);
  return (["x", "linkedin", "threads", "bluesky"] as const).map((n) => buildPost(top, n, others));
}

/** Facette de lien Bluesky : positions en octets UTF-8 (app.bsky.richtext.facet). */
export function linkFacet(text: string, url: string): { index: { byteStart: number; byteEnd: number }; features: { $type: string; uri: string }[] } | null {
  const at = text.lastIndexOf(url);
  if (at < 0) return null;
  const enc = new TextEncoder();
  const byteStart = enc.encode(text.slice(0, at)).length;
  return { index: { byteStart, byteEnd: byteStart + enc.encode(url).length }, features: [{ $type: "app.bsky.richtext.facet#link", uri: url }] };
}
