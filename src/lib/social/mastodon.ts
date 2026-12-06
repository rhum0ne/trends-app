// Publication sur Mastodon (docs/distribution.md) : API officielle, jeton d'application d'un compte marqué « bot »
// (portées write:statuses et write:media). Un post par jour au plus, avec l'image de la tendance si elle passe.

import { env, requireEnv } from "@/lib/env";
import { trendName } from "@/lib/format";
import { SITE_URL } from "@/lib/links";
import { buildPost, type SocialTrend } from "./posts";

/** Attente du traitement de l'image (réponse 202) : au-delà, le post part sans image. */
const MEDIA_WAIT_MS = 20_000;

export function mastodonConfigured(): boolean {
  return Boolean(env("MASTODON_INSTANCE") && env("MASTODON_ACCESS_TOKEN"));
}

function instance(): string {
  return requireEnv("MASTODON_INSTANCE").replace(/\/$/, "");
}

function auth(): Record<string, string> {
  return { Authorization: `Bearer ${requireEnv("MASTODON_ACCESS_TOKEN")}` };
}

/** Envoie l'image 1200×630 de la tendance ; null si elle n'est pas prête à temps ou si l'envoi échoue. */
async function uploadImage(trend: SocialTrend): Promise<string | null> {
  try {
    const img = await fetch(`${SITE_URL}${trend.path}/og`, { signal: AbortSignal.timeout(20_000) });
    if (!img.ok) return null;
    const form = new FormData();
    form.append("file", new Blob([await img.arrayBuffer()], { type: img.headers.get("content-type") ?? "image/png" }), "trend.png");
    form.append("description", `${trendName(trend)}, ${trend.heat} degrees on trends°, the internet's weather report.`);
    const res = await fetch(`${instance()}/api/v2/media`, { method: "POST", headers: auth(), body: form, signal: AbortSignal.timeout(30_000) });
    if (res.status !== 200 && res.status !== 202) return null;
    const media = (await res.json()) as { id: string; url: string | null };
    if (res.status === 200 && media.url) return media.id;
    // 202 : traitement en cours, on relit jusqu'à ce que l'adresse soit prête
    const until = Date.now() + MEDIA_WAIT_MS;
    while (Date.now() < until) {
      await new Promise((r) => setTimeout(r, 2_000));
      const check = await fetch(`${instance()}/api/v1/media/${encodeURIComponent(media.id)}`, { headers: auth(), signal: AbortSignal.timeout(10_000) });
      if (check.status === 200) return media.id;
      if (check.status !== 206) return null;
    }
    return null;
  } catch {
    return null;
  }
}

/** Publie le post du jour. Renvoie l'adresse du post. Lève une erreur sans détail sensible en cas d'échec. */
export async function postToMastodon(trend: SocialTrend, day: string): Promise<{ url: string; text: string }> {
  const post = buildPost(trend, "mastodon");
  const mediaId = await uploadImage(trend);
  const body = new URLSearchParams({ status: post.text, visibility: "public", language: "en" });
  if (mediaId) body.append("media_ids[]", mediaId);
  const res = await fetch(`${instance()}/api/v1/statuses`, {
    method: "POST",
    // Clé d'idempotence : un nouvel essai dans l'heure ne publie jamais deux fois
    headers: { ...auth(), "Content-Type": "application/x-www-form-urlencoded", "Idempotency-Key": `trends-${day}-${trend.slug}` },
    body,
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`mastodon statuses: HTTP ${res.status}`);
  const out = (await res.json()) as { url?: string; uri: string };
  return { url: out.url ?? out.uri, text: post.text };
}
