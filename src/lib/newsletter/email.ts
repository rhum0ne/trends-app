// Emails de la newsletter (docs/distribution.md) : fonctions pures, testées.
// Une seule tendance mise en avant (la tendance du jour, avec une idée de post), puis les autres en bref.
// Pas de photo Pexels brute (le filtre thermique ne passe pas dans un email) : l'image 1200×630 de la tendance.

import { trendName } from "@/lib/format";
import { heatLevelIndex } from "@/lib/heat/levels";
import { GOOGLE_TRENDS_URL, SITE_URL, UPTAKE_URL, UPTAKE_WRITE_URL } from "@/lib/links";
import { escapeXml as esc } from "@/lib/feed/rss";
import type { TrendView } from "@/lib/types";

/** Échelle thermique (docs/design/tokens.json) et couleur du texte posé dessus. */
const HEAT_HEX = ["#2457ff", "#7b3cff", "#e4358c", "#ff7a1a", "#ffd84d"] as const;
const ON_HEAT = ["#ffffff", "#ffffff", "#120f1e", "#120f1e", "#120f1e"] as const;
const FONT = "Archivo, 'Helvetica Neue', Helvetica, Arial, sans-serif";

export interface EmailMessage {
  subject: string;
  html: string;
  text: string;
}

export type NewsletterTrend = Pick<TrendView, "slug" | "topic" | "title" | "why" | "heat" | "angles" | "brand_safe" | "risk" | "is_top" | "lifespan">;

export function trendUrl(slug: string): string {
  return `${SITE_URL}/t/${slug}?utm_source=newsletter&utm_medium=email`;
}

export function unsubscribeUrl(token: string): string {
  return `${SITE_URL}/newsletter?action=unsubscribe&token=${encodeURIComponent(token)}`;
}

export function confirmUrl(token: string): string {
  return `${SITE_URL}/newsletter?action=confirm&token=${encodeURIComponent(token)}`;
}

function heatPill(heat: number): string {
  const i = heatLevelIndex(heat);
  return `<span style="display:inline-block;padding:2px 10px;border-radius:999px;background:${HEAT_HEX[i]};color:${ON_HEAT[i]};font-weight:800;font-size:14px">${heat}°</span>`;
}

function layout(body: string, footer: string): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light dark"></head>
<body style="margin:0;padding:0;background:#f7f5fb;font-family:${FONT};color:#120f1e">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f5fb"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px">
<tr><td style="padding:24px 24px 0"><a href="${SITE_URL}/?utm_source=newsletter&amp;utm_medium=email" style="color:#120f1e;text-decoration:none;font-weight:800;font-size:22px;letter-spacing:-0.5px">trends°</a></td></tr>
${body}
<tr><td style="padding:16px 24px 24px;font-size:12px;line-height:1.5;color:#5b566b;border-top:1px solid #ebe8f2">${footer}</td></tr>
</table></td></tr></table></body></html>`;
}

/**
 * La newsletter du jour. `trends` : les tendances visibles du jour, triées par chaleur.
 * Renvoie null s'il n'y a rien à envoyer (jamais d'email vide).
 */
export function buildDailyEmail(trends: NewsletterTrend[], opts: { unsubscribe: string }): EmailMessage | null {
  if (trends.length === 0) return null;
  const top = trends.find((t) => t.is_top) ?? trends[0];
  const others = trends.filter((t) => t.slug !== top.slug).slice(0, 4);
  const angle = top.angles[0];
  const name = trendName(top);
  const subject = `${name} is heating up (${top.heat}°) · trends°`;

  const othersHtml = others.length
    ? `<tr><td style="padding:24px 24px 8px;font-weight:800;font-size:18px">also heating up</td></tr>
${others
  .map(
    (t) => `<tr><td style="padding:8px 24px">
<a href="${esc(trendUrl(t.slug))}" style="color:#120f1e;text-decoration:none"><strong style="font-size:16px">${esc(trendName(t))}</strong></a> ${heatPill(t.heat)}
<div style="font-size:14px;line-height:1.5;color:#3b3648;margin-top:4px">${esc(t.why)}</div></td></tr>`,
  )
  .join("\n")}`
    : "";

  const body = `<tr><td style="padding:16px 24px 0;font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:#5b566b">Today's forecast</td></tr>
<tr><td style="padding:8px 24px 0"><a href="${esc(trendUrl(top.slug))}"><img src="${SITE_URL}/t/${encodeURIComponent(top.slug)}/og" width="512" alt="${esc(name)} on trends°" style="display:block;width:100%;max-width:512px;height:auto;border-radius:12px;border:0"></a></td></tr>
<tr><td style="padding:16px 24px 0"><strong style="font-size:24px;line-height:1.2">${esc(name)}</strong> ${heatPill(top.heat)}</td></tr>
<tr><td style="padding:8px 24px 0;font-size:16px;line-height:1.5">${esc(top.why)}</td></tr>
${top.brand_safe ? "" : `<tr><td style="padding:8px 24px 0;font-size:14px;line-height:1.5;color:#8a4b00"><strong>Handle with care.</strong> ${esc(top.risk ?? "Check the context before posting.")}</td></tr>`}
${
  angle
    ? `<tr><td style="padding:16px 24px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f2effa;border-radius:12px"><tr><td style="padding:16px">
<div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:#5b566b">Post idea · ${esc(angle.tag)}</div>
<div style="font-size:16px;font-weight:800;margin-top:6px">${esc(angle.title)}</div>
<div style="font-size:15px;line-height:1.5;margin-top:6px">${esc(angle.example)}</div>
<div style="font-size:13px;color:#5b566b;margin-top:6px">Fits: ${esc(angle.fits)}</div>
</td></tr></table></td></tr>`
    : ""
}
<tr><td style="padding:16px 24px 0"><a href="${esc(trendUrl(top.slug))}" style="display:inline-block;padding:12px 20px;border-radius:999px;background:#ffd84d;color:#120f1e;font-weight:800;text-decoration:none">${top.angles.length > 1 ? `See all ${top.angles.length} post angles` : "Read the trend"}</a>
&nbsp; <a href="${esc(UPTAKE_WRITE_URL)}" style="color:#120f1e;font-weight:700">Write it in upTake</a></td></tr>
${othersHtml}`;

  const footer = `You get this email because you subscribed to the daily forecast on trends.uptake.me.
<a href="${esc(opts.unsubscribe)}" style="color:#5b566b">Unsubscribe</a> in one click.<br>
Heat and forecasts are computed by trends°. Data source: <a href="${GOOGLE_TRENDS_URL}" style="color:#5b566b">Google Trends</a>, Wikipedia, Bluesky and Hacker News.<br>
<a href="${esc(UPTAKE_URL)}" style="color:#5b566b">Powered by upTake</a>`;

  const text = [
    `Today's forecast: ${name}, ${top.heat}°`,
    "",
    top.why,
    top.brand_safe ? "" : `Handle with care. ${top.risk ?? "Check the context before posting."}`,
    angle ? `\nPost idea (${angle.tag}): ${angle.title}\n${angle.example}\nFits: ${angle.fits}` : "",
    "",
    `Read the trend: ${trendUrl(top.slug)}`,
    others.length ? `\nAlso heating up:\n${others.map((t) => `- ${trendName(t)}, ${t.heat}°: ${trendUrl(t.slug)}`).join("\n")}` : "",
    "",
    "--",
    `Unsubscribe: ${opts.unsubscribe}`,
    `Powered by upTake: ${UPTAKE_URL}`,
  ]
    .filter((l, i, a) => !(l === "" && a[i - 1] === ""))
    .join("\n");

  return { subject, html: layout(body, footer), text };
}

/** Email de confirmation (double opt-in) : rien n'est envoyé tant que le lien n'a pas été suivi. */
export function buildConfirmEmail(token: string): EmailMessage {
  const url = confirmUrl(token);
  const body = `<tr><td style="padding:16px 24px 0;font-size:24px;font-weight:800">Confirm your daily forecast</td></tr>
<tr><td style="padding:8px 24px 0;font-size:16px;line-height:1.5">Every morning, the trend of the day and one way to post about it for your product. One email a day, unsubscribe in one click.</td></tr>
<tr><td style="padding:16px 24px 0"><a href="${esc(url)}" style="display:inline-block;padding:12px 20px;border-radius:999px;background:#ffd84d;color:#120f1e;font-weight:800;text-decoration:none">Confirm my subscription</a></td></tr>
<tr><td style="padding:16px 24px 0;font-size:14px;line-height:1.5;color:#5b566b">Didn't ask for this? Ignore this email: you won't hear from us again.</td></tr>`;
  return {
    subject: "Confirm your daily forecast · trends°",
    html: layout(body, `<a href="${esc(UPTAKE_URL)}" style="color:#5b566b">Powered by upTake</a>`),
    text: `Confirm your daily forecast from trends°:\n${url}\n\nEvery morning, the trend of the day and one way to post about it for your product. Didn't ask for this? Ignore this email.`,
  };
}
