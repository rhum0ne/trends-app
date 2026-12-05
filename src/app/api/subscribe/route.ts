import { connection } from "next/server";
import { z } from "zod";
import { hasDb } from "@/lib/supabase/server";
import { flags } from "@/lib/env";
import { clientIp, limiter } from "@/lib/api/ratelimit";
import { emailConfigured } from "@/lib/newsletter/resend";
import { subscribe } from "@/lib/newsletter/subscribers";

const Body = z.object({ email: z.email().max(200), consent: z.literal(true) });

// Inscription à la newsletter (docs/distribution.md) : envoie un lien de confirmation (double opt-in).
// Limité à 5 demandes par jour et par visiteur (compteur en mémoire, IP jamais stockée).
// La réponse ne dit jamais si l'adresse était déjà inscrite.
export async function POST(request: Request) {
  await connection();
  if (!flags.newsletter()) return Response.json({ error: { code: "not_found", message: "Not found" } }, { status: 404 });
  if (!limiter("subscribe").hit(clientIp(request.headers), 5).allowed) {
    return Response.json({ error: { code: "rate_limited", message: "Too many requests today" } }, { status: 429, headers: { "Retry-After": "3600" } });
  }
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: { code: "invalid", message: "Enter a valid email and tick the box" } }, { status: 400 });
  if (!hasDb() || !emailConfigured()) return Response.json({ error: { code: "unavailable", message: "Try again later" } }, { status: 503 });
  const outcome = await subscribe(parsed.data.email.trim().toLowerCase());
  if (outcome === "unavailable") return Response.json({ error: { code: "unavailable", message: "Try again later" } }, { status: 503 });
  return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
