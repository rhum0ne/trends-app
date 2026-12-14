// Recherche, choix et copie des photos dans Supabase Storage (docs/images.md § 2).
// Le site et l'API ne servent jamais l'adresse de Pexels : on copie src.large2x dans le bucket.

import sharp from "sharp";
import { db, fetchAll, IMAGE_BUCKET } from "@/lib/supabase/server";
import type { Category } from "@/lib/types";
import type { Json } from "@/lib/supabase/database.types";
import { CATEGORY_IMAGE_QUERY, parseImageQueries } from "./queries";
import { pickPhoto, searchPexels, usablePhotos, type PexelsPhoto } from "./pexels";
import { MAX_VISION_CANDIDATES, scorePhotos, visionEnabled } from "./vision";
import { toneCurve } from "./thermal";
import { addDays, parisToday } from "@/lib/format";

export interface PhotoOutcome {
  ok: boolean;
  pexelsId?: number;
  /** Score de la vision (0–10), absent si la photo a été prise sans elle. */
  score?: number;
  reason?: string;
}

/** Candidates gardées par requête avant la notation (4 requêtes au plus, 12 vignettes au plus). */
const PER_QUERY = 4;

async function recentlyUsedIds(): Promise<Set<number>> {
  const since = `${addDays(parisToday(), -30)}T00:00:00Z`;
  const rows = await fetchAll(() => db().from("trend_images").select("pexels_id").gte("created_at", since));
  return new Set(rows.map((r) => Number(r.pexels_id)));
}

/** Courbe de tonalité d'une photo (docs/images.md § 4), calculée sur une vignette en niveaux de gris. */
export async function toneOf(bytes: Uint8Array): Promise<number[]> {
  const { data } = await sharp(bytes).resize(128, 128, { fit: "inside" }).greyscale().raw().toBuffer({ resolveWithObject: true });
  return toneCurve(data);
}

async function copyToStorage(slug: string, photo: PexelsPhoto): Promise<{ path: string; width: number; height: number; tone: number[] | null }> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20_000);
  try {
    const res = await fetch(photo.src.large2x, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`download HTTP ${res.status}`);
    const bytes = new Uint8Array(await res.arrayBuffer());
    // Dimensions réelles du fichier copié (next/image en a besoin)
    const meta = await sharp(bytes).metadata();
    const path = `${slug}-${photo.id}.jpg`;
    const { error } = await db().storage.from(IMAGE_BUCKET).upload(path, bytes, { contentType: "image/jpeg", upsert: true, cacheControl: "31536000" });
    if (error) throw new Error(`storage: ${error.message}`);
    const tone = await toneOf(bytes).catch(() => null);
    return { path, width: meta.width ?? photo.width, height: meta.height ?? photo.height, tone };
  } finally {
    clearTimeout(timer);
  }
}

async function saveImage(trendId: string, slug: string, photo: PexelsPhoto, query: string, candidates: PexelsPhoto[]): Promise<void> {
  const { path, width, height, tone } = await copyToStorage(slug, photo);
  const client = db();
  await client.from("trend_images").update({ active: false }).eq("trend_id", trendId).eq("active", true);
  const { error } = await client.from("trend_images").insert({
    trend_id: trendId,
    pexels_id: photo.id,
    storage_path: path,
    width,
    height,
    avg_color: photo.avg_color,
    tone,
    alt: (photo.alt || query).slice(0, 300),
    photographer: photo.photographer,
    photographer_url: photo.photographer_url,
    pexels_url: photo.url,
    query,
    candidates: candidates.map((c) => ({ ...c })) as unknown as Json,
    active: true,
  });
  if (error) throw new Error(`trend_images: ${error.message}`);
}

/**
 * Photo d'une nouvelle tendance (docs/images.md § 2) : les requêtes de l'analyse puis celle de la catégorie,
 * 4 candidates utilisables par requête, notées par la vision ; la meilleure si elle atteint le score minimum,
 * sinon pas de photo. Vision indisponible (pas de clé, plafond atteint, erreur) : première photo utilisable.
 */
export async function attachPhoto(trend: { id: string; slug: string; topic: string; why: string | null; image_query: string | null; category: Category }): Promise<PhotoOutcome> {
  try {
    const used = await recentlyUsedIds();
    const queries = [...parseImageQueries(trend.image_query), CATEGORY_IMAGE_QUERY[trend.category]].filter((q, i, a) => Boolean(q) && a.indexOf(q) === i);
    const pool: { photo: PexelsPhoto; query: string }[] = [];
    for (const query of queries) {
      const res = await searchPexels(query);
      if (!res.ok) {
        if (!pool.length) return { ok: false, reason: res.reason };
        break;
      }
      for (const photo of usablePhotos(res.photos, used).slice(0, PER_QUERY)) {
        if (!pool.some((c) => c.photo.id === photo.id)) pool.push({ photo, query });
      }
    }
    if (!pool.length) return { ok: false, reason: "no_photo" };
    const candidates = pool.slice(0, MAX_VISION_CANDIDATES);
    const queryOf = (p: PexelsPhoto) => candidates.find((c) => c.photo.id === p.id)?.query ?? queries[0];

    if (visionEnabled()) {
      try {
        const { ranked, best } = await scorePhotos(trend, candidates.map((c) => c.photo));
        if (!best) return { ok: false, reason: `no_good_photo (best ${ranked[0]?.score ?? "none"})` };
        // Gardées dans l'ordre de la vision : « Next photo » propose ensuite la suivante la mieux notée
        await saveImage(trend.id, trend.slug, best.photo, queryOf(best.photo), ranked.map((r) => r.photo));
        return { ok: true, pexelsId: best.photo.id, score: best.score };
      } catch (e) {
        console.error("photo vision failed, falling back to the first usable photo", (e as Error).message);
      }
    }
    const photo = pickPhoto(candidates.map((c) => c.photo), used)!;
    await saveImage(trend.id, trend.slug, photo, queryOf(photo), candidates.map((c) => c.photo));
    return { ok: true, pexelsId: photo.id };
  } catch (e) {
    return { ok: false, reason: (e as Error).message.slice(0, 200) };
  }
}

/** « Next photo » (admin) : photo suivante des résultats gardés, sinon nouvelle recherche. */
export async function nextPhoto(trendId: string): Promise<PhotoOutcome> {
  const client = db();
  const { data: trend } = await client.from("trends").select("id, slug, image_query, category").eq("id", trendId).maybeSingle();
  if (!trend) return { ok: false, reason: "unknown trend" };
  const { data: images } = await client.from("trend_images").select("*").eq("trend_id", trendId).order("created_at", { ascending: false });
  const current = images?.find((i) => i.active) ?? images?.[0];
  const tried = new Set((images ?? []).map((i) => Number(i.pexels_id)));
  const used = await recentlyUsedIds();
  for (const id of tried) used.add(id);
  const kept = (Array.isArray(current?.candidates) ? (current!.candidates as unknown as PexelsPhoto[]) : []).filter(Boolean);
  const fromKept = pickPhoto(kept, used);
  try {
    if (fromKept && current) {
      await saveImage(trendId, trend.slug, fromKept, current.query, kept);
      return { ok: true, pexelsId: fromKept.id };
    }
    // Nouvelle recherche, en commençant par la requête de la catégorie si la première est épuisée
    for (const query of [CATEGORY_IMAGE_QUERY[trend.category as Category], ...parseImageQueries(trend.image_query)].filter((q, i, a) => Boolean(q) && a.indexOf(q) === i)) {
      const res = await searchPexels(query);
      if (!res.ok) return { ok: false, reason: res.reason };
      const photo = pickPhoto(res.photos, used);
      if (photo) {
        await saveImage(trendId, trend.slug, photo, query, res.photos);
        return { ok: true, pexelsId: photo.id };
      }
    }
    return { ok: false, reason: "no_photo" };
  } catch (e) {
    return { ok: false, reason: (e as Error).message.slice(0, 200) };
  }
}

/** « Remove photo » (admin) : la tendance s'affiche sans photo. */
export async function removePhoto(trendId: string): Promise<void> {
  const { error } = await db().from("trend_images").update({ active: false }).eq("trend_id", trendId).eq("active", true);
  if (error) throw new Error(error.message);
}

/**
 * Rattrapage : calcule la courbe de tonalité des photos actives qui n'en ont pas (copiées avant son ajout,
 * ou calcul en échec). Appelé par le rafraîchissement horaire ; ne lève jamais d'erreur.
 */
export async function backfillTones(limit = 20): Promise<number> {
  try {
    const client = db();
    const { data } = await client.from("trend_images").select("id, storage_path").eq("active", true).is("tone", null).limit(limit);
    let done = 0;
    for (const row of data ?? []) {
      try {
        const { data: file, error } = await client.storage.from(IMAGE_BUCKET).download(row.storage_path);
        if (error || !file) continue;
        const tone = await toneOf(new Uint8Array(await file.arrayBuffer()));
        const { error: e } = await client.from("trend_images").update({ tone }).eq("id", row.id);
        if (!e) done++;
      } catch {
        // Photo illisible : nouvel essai à la prochaine heure
      }
    }
    return done;
  } catch {
    return 0;
  }
}
