// Choix de la photo par vision (docs/images.md § 2) : l'IA regarde les vignettes des photos candidates
// et note leur lien avec la tendance du jour. Sous le score minimum, pas de photo : mieux vaut le dégradé
// de repli qu'une photo hors sujet. Un seul appel par nouvelle tendance, jamais pendant une visite.

import { z } from "zod";
import { env } from "@/lib/env";
import { generateStructured } from "@/lib/ai/generate";
import { MIN_WIDTH, type PexelsPhoto } from "./pexels";

export const DEFAULT_VISION_MODEL = "claude-haiku-5-5";
/** Score (0–10) en dessous duquel aucune photo n'est gardée. */
export const MIN_VISION_SCORE = 6;
/** Vignettes envoyées au plus par appel. */
export const MAX_VISION_CANDIDATES = 12;

export const VisionSchema = z.object({
  photos: z.array(
    z.object({
      index: z.number(),
      score: z.number(),
      brand_or_text: z.boolean(),
      private_person: z.boolean(),
    }),
  ),
});
export type VisionVerdict = z.infer<typeof VisionSchema>["photos"][number];

export interface VisionTrend {
  topic: string;
  why: string | null;
  category: string;
}

export interface VisionRanking {
  /** Photos permises (ni marque ni personne en gros plan), de la mieux notée à la moins bien notée. */
  ranked: { photo: PexelsPhoto; score: number }[];
  /** La meilleure si elle atteint le score minimum, sinon null. */
  best: { photo: PexelsPhoto; score: number } | null;
}

/**
 * rankByVision (pure) : applique les verdicts (index à partir de 1) aux candidates. Écarte une photo
 * marquée marque/texte ou personne privée, et une photo sans verdict. À score égal, le paysage large passe devant,
 * puis l'ordre des requêtes.
 */
export function rankByVision(candidates: PexelsPhoto[], verdicts: VisionVerdict[], minScore = MIN_VISION_SCORE): VisionRanking {
  const byIndex = new Map<number, VisionVerdict>();
  for (const v of verdicts) if (Number.isInteger(v.index) && !byIndex.has(v.index)) byIndex.set(v.index, v);
  const wide = (p: PexelsPhoto) => (p.width >= p.height && p.width >= MIN_WIDTH ? 1 : 0);
  const ranked = candidates
    .map((photo, i) => ({ photo, i, v: byIndex.get(i + 1) }))
    .filter((c): c is { photo: PexelsPhoto; i: number; v: VisionVerdict } => Boolean(c.v) && !c.v!.brand_or_text && !c.v!.private_person)
    .map((c) => ({ photo: c.photo, i: c.i, score: Math.max(0, Math.min(10, Math.round(c.v.score))) }))
    .sort((a, b) => b.score - a.score || wide(b.photo) - wide(a.photo) || a.i - b.i)
    .map(({ photo, score }) => ({ photo, score }));
  const best = ranked[0] && ranked[0].score >= minScore ? ranked[0] : null;
  return { ranked, best };
}

export const VISION_SYSTEM = `You are the photo editor of trends°, "the internet's weather report". Each trend gets one stock photo, shown through a thermal-camera filter (bright areas turn yellow, dark areas blue).
You get numbered photos (1, 2, 3…, in the order shown) and today's trend. Rate every photo.

- "score" from 0 to 10: how well the photo makes a reader think of this trend today.
  9-10: instantly evokes the trend or today's news about it. 6-8: a clear nod to it, or its real setting. 3-5: only fits the category or the mood. 0-2: generic, off-topic or misleading.
  Prefer bright, well-lit photos with clear shapes; a dark or murky photo loses 2 points.
  Never reward a photo that could pass as an official image of the brand, game, film or event.
- "brand_or_text": true when a logo, a brand name, readable text, packaging or a screen showing a game, app or film is a main element of the photo.
- "private_person": true when a recognisable face in close-up is the main subject. Crowds, people from behind, hands or small figures are fine.
Return one entry per photo, with its number as "index".`;

/** Le choix par vision est actif si la clé de l'IA est là (le plafond de dépense s'applique comme ailleurs). */
export function visionEnabled(): boolean {
  return Boolean(env("ANTHROPIC_API_KEY")) && env("IMAGE_VISION") !== "false";
}

/** Vignette envoyée à l'IA : la plus petite taille utile de Pexels. */
export function thumbOf(p: PexelsPhoto): string {
  return p.src.medium || p.src.large;
}

/** Appelle l'IA (via generateStructured) et classe les candidates. Lève une erreur si l'appel échoue. */
export async function scorePhotos(trend: VisionTrend, candidates: PexelsPhoto[]): Promise<VisionRanking> {
  const list = candidates.slice(0, MAX_VISION_CANDIDATES);
  const { data } = await generateStructured({
    purpose: "photo",
    system: VISION_SYSTEM,
    prompt: `Trend: ${trend.topic} (category: ${trend.category})\nWhy it's heating up: ${trend.why ?? "(not given)"}\n\nRate the ${list.length} photos above, numbered 1 to ${list.length} in order.`,
    schema: VisionSchema,
    images: list.map(thumbOf),
    model: env("AI_VISION_MODEL") ?? DEFAULT_VISION_MODEL,
    thinking: false,
  });
  return rankByVision(list, data.photos);
}
