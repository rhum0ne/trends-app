// Publication sur Threads (docs/distribution.md) : API Threads officielle de Meta, compte testeur de l'application,
// portées threads_basic et threads_content_publish. Deux temps : conteneur, puis publication.
// Le jeton longue durée vit 60 jours : il est renouvelé chaque semaine et gardé en base (`social_tokens`) ;
// THREADS_ACCESS_TOKEN ne sert que tant qu'aucun jeton renouvelé n'existe.

import { env, requireEnv } from "@/lib/env";
import { db } from "@/lib/supabase/server";
import { buildPost, type SocialTrend } from "./posts";

const API = "https://graph.threads.net";
const VERSION = "v1.0";
/** Renouveler le jeton une fois par semaine (il doit avoir au moins 24 h et ne pas être expiré). */
export const REFRESH_AFTER_DAYS = 7;
/** État du conteneur : relu toutes les 10 s, 6 fois au plus (Meta conseille d'attendre ~30 s avant de publier). */
const STATUS_TRIES = 6;
const STATUS_EVERY_MS = 10_000;

export function threadsConfigured(): boolean {
  return Boolean(env("THREADS_USER_ID") && env("THREADS_ACCESS_TOKEN"));
}

/** Faut-il renouveler le jeton ? Jamais renouvelé (jeton de l'environnement) ou renouvelé il y a 7 jours ou plus. */
export function shouldRefresh(refreshedAt: string | null, now: Date): boolean {
  if (!refreshedAt) return true;
  return now.getTime() - Date.parse(refreshedAt) >= REFRESH_AFTER_DAYS * 86_400_000;
}

async function storedToken(): Promise<{ token: string; refreshed_at: string | null }> {
  const { data } = await db().from("social_tokens").select("token, refreshed_at").eq("channel", "threads").maybeSingle();
  return data ?? { token: requireEnv("THREADS_ACCESS_TOKEN"), refreshed_at: null };
}

/** Jeton à utiliser, renouvelé au besoin. Un renouvellement en échec (jeton de moins de 24 h…) garde l'ancien. */
async function accessToken(now = new Date()): Promise<string> {
  const current = await storedToken();
  if (!shouldRefresh(current.refreshed_at, now)) return current.token;
  try {
    const url = `${API}/refresh_access_token?grant_type=th_refresh_token&access_token=${encodeURIComponent(current.token)}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(15_000) });
    if (!res.ok) return current.token;
    const out = (await res.json()) as { access_token?: string; expires_in?: number };
    if (!out.access_token) return current.token;
    await db()
      .from("social_tokens")
      .upsert({
        channel: "threads",
        token: out.access_token,
        expires_at: out.expires_in ? new Date(now.getTime() + out.expires_in * 1000).toISOString() : null,
        refreshed_at: now.toISOString(),
      });
    return out.access_token;
  } catch {
    return current.token;
  }
}

async function graph<T>(path: string, token: string, params: Record<string, string>, method: "GET" | "POST" = "POST"): Promise<T> {
  const qs = new URLSearchParams(params);
  const url = `${API}/${VERSION}/${path}${method === "GET" ? `?${qs}` : ""}`;
  const res = await fetch(url, {
    method,
    headers: { Authorization: `Bearer ${token}`, ...(method === "POST" ? { "Content-Type": "application/x-www-form-urlencoded" } : {}) },
    ...(method === "POST" ? { body: qs } : {}),
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`threads ${path.split("/").pop()}: HTTP ${res.status}`);
  return (await res.json()) as T;
}

/** Publie le post du jour (texte et carte de lien vers la tendance). Renvoie l'identifiant du post. */
export async function postToThreads(trend: SocialTrend): Promise<{ id: string; text: string }> {
  const token = await accessToken();
  const user = encodeURIComponent(requireEnv("THREADS_USER_ID"));
  const post = buildPost(trend, "threads");
  const container = await graph<{ id: string }>(`${user}/threads`, token, { media_type: "TEXT", text: post.text, link_attachment: post.url });
  let status = "IN_PROGRESS";
  for (let i = 0; i < STATUS_TRIES && status !== "FINISHED"; i++) {
    await new Promise((r) => setTimeout(r, STATUS_EVERY_MS));
    status = (await graph<{ status?: string }>(encodeURIComponent(container.id), token, { fields: "status" }, "GET")).status ?? "IN_PROGRESS";
    if (status === "ERROR" || status === "EXPIRED") throw new Error(`threads container: ${status}`);
  }
  if (status !== "FINISHED") throw new Error("threads container: not ready in time");
  const out = await graph<{ id: string }>(`${user}/threads_publish`, token, { creation_id: container.id });
  return { id: out.id, text: post.text };
}
