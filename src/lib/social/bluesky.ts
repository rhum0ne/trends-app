// Publication sur Bluesky (docs/distribution.md) : API AT Protocol officielle, mot de passe d'application
// (jamais le mot de passe du compte). Un post par jour au plus, avec une carte de lien vers la tendance.

import { env, requireEnv } from "@/lib/env";
import { trendName } from "@/lib/format";
import { SITE_URL } from "@/lib/links";
import { buildPost, linkFacet, type SocialTrend } from "./posts";

/** Bluesky refuse les vignettes de plus de 1 Mo : au-delà, la carte part sans image. */
const MAX_THUMB_BYTES = 976_000;

function service(): string {
  return (env("BLUESKY_SERVICE") ?? "https://bsky.social").replace(/\/$/, "");
}

export function blueskyConfigured(): boolean {
  return Boolean(env("BLUESKY_HANDLE") && env("BLUESKY_APP_PASSWORD"));
}

async function xrpc<T>(method: string, init: RequestInit): Promise<T> {
  const res = await fetch(`${service()}/xrpc/${method}`, { ...init, signal: AbortSignal.timeout(15_000) });
  if (!res.ok) throw new Error(`bluesky ${method}: HTTP ${res.status}`);
  return (await res.json()) as T;
}

async function thumbnail(slug: string, jwt: string): Promise<unknown | null> {
  try {
    const img = await fetch(`${SITE_URL}/t/${encodeURIComponent(slug)}/og`, { signal: AbortSignal.timeout(20_000) });
    if (!img.ok) return null;
    const bytes = new Uint8Array(await img.arrayBuffer());
    if (bytes.byteLength > MAX_THUMB_BYTES) return null;
    const out = await xrpc<{ blob: unknown }>("com.atproto.repo.uploadBlob", {
      method: "POST",
      headers: { Authorization: `Bearer ${jwt}`, "Content-Type": img.headers.get("content-type") ?? "image/png" },
      body: bytes,
    });
    return out.blob;
  } catch {
    return null;
  }
}

/** Publie le post du jour. Renvoie l'URI du post. Lève une erreur sans détail sensible en cas d'échec. */
export async function postToBluesky(trend: SocialTrend): Promise<{ uri: string; text: string }> {
  const session = await xrpc<{ accessJwt: string; did: string }>("com.atproto.server.createSession", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identifier: requireEnv("BLUESKY_HANDLE"), password: requireEnv("BLUESKY_APP_PASSWORD") }),
  });
  const post = buildPost(trend, "bluesky");
  const facet = linkFacet(post.text, post.url);
  const thumb = await thumbnail(trend.slug, session.accessJwt);
  const record = {
    $type: "app.bsky.feed.post",
    text: post.text,
    createdAt: new Date().toISOString(),
    langs: ["en"],
    ...(facet ? { facets: [facet] } : {}),
    embed: {
      $type: "app.bsky.embed.external",
      external: { uri: post.url, title: `${trendName(trend)} is heating up · trends°`, description: trend.why, ...(thumb ? { thumb } : {}) },
    },
  };
  const out = await xrpc<{ uri: string }>("com.atproto.repo.createRecord", {
    method: "POST",
    headers: { Authorization: `Bearer ${session.accessJwt}`, "Content-Type": "application/json" },
    body: JSON.stringify({ repo: session.did, collection: "app.bsky.feed.post", record }),
  });
  return { uri: out.uri, text: post.text };
}
