// Flux RSS des tendances (docs/pages.md § Flux et newsletter) : une entrée par tendance, datée de sa première
// apparition. Fonction pure, testée. Jamais de données brutes des sources (CLAUDE.md § 7).

import { trendName } from "@/lib/format";
import { SITE_URL, UPTAKE_URL } from "@/lib/links";
import type { TrendView } from "@/lib/types";

export const FEED_PATH = "/feed.xml";
export const FEED_TITLE = "trends° · the internet's weather report";
export const FEED_DESCRIPTION = "The trend of the day, and how to use it for your product. Powered by upTake.";

export function escapeXml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}

/** Date RFC 822 d'un jour YYYY-MM-DD, à 06:30 heure de Paris environ (05:30 UTC), heure de la prévision. */
function rfc822(day: string): string {
  return new Date(`${day}T05:30:00Z`).toUTCString();
}

export type FeedTrend = Pick<TrendView, "slug" | "path" | "topic" | "title" | "category" | "why" | "heat" | "angles" | "first_seen" | "brand_safe" | "image">;

/** Une entrée par slug, la plus récente d'abord. */
export function buildRss(trends: FeedTrend[], lastBuild: string | null): string {
  const seen = new Set<string>();
  const items = [...trends]
    .sort((a, b) => b.first_seen.localeCompare(a.first_seen) || b.heat - a.heat)
    .filter((t) => (seen.has(t.slug) ? false : (seen.add(t.slug), true)))
    .slice(0, 50)
    .map((t) => {
      const url = `${SITE_URL}${t.path}`;
      const angle = t.angles[0];
      const html = [
        `<p>${escapeXml(t.why)}</p>`,
        angle ? `<p><strong>Post idea: ${escapeXml(angle.title)}</strong><br/>${escapeXml(angle.example)}</p>` : "",
        t.brand_safe ? "" : "<p>Handle with care: read the brand-safety notes before posting.</p>",
        `<p><a href="${url}">Read the trend</a> · <a href="${UPTAKE_URL}">Powered by upTake</a></p>`,
      ].join("");
      return [
        "<item>",
        `<title>${escapeXml(`${trendName(t)} · ${t.heat}°`)}</title>`,
        `<link>${url}</link>`,
        `<guid isPermaLink="true">${url}</guid>`,
        `<pubDate>${rfc822(t.first_seen)}</pubDate>`,
        `<category>${escapeXml(t.category)}</category>`,
        `<description>${escapeXml(html)}</description>`,
        t.image ? `<enclosure url="${escapeXml(t.image.url)}" type="image/jpeg" length="0"/>` : "",
        "</item>",
      ].join("");
    });
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "<channel>",
    `<title>${escapeXml(FEED_TITLE)}</title>`,
    `<link>${SITE_URL}/</link>`,
    `<description>${escapeXml(FEED_DESCRIPTION)}</description>`,
    "<language>en</language>",
    lastBuild ? `<lastBuildDate>${new Date(lastBuild).toUTCString()}</lastBuildDate>` : "",
    `<atom:link href="${SITE_URL}${FEED_PATH}" rel="self" type="application/rss+xml"/>`,
    ...items,
    "</channel>",
    "</rss>",
  ].join("\n");
}
