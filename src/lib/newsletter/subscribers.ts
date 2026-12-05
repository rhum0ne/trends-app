// Abonnés (docs/distribution.md) : double confirmation, désinscription en un clic. Le seul email stocké ici est
// celui laissé volontairement (CLAUDE.md § 9) ; aucune IP, aucun suivi d'ouverture.

import { randomBytes } from "node:crypto";
import { db } from "@/lib/supabase/server";
import { SITE_URL } from "@/lib/links";
import { buildConfirmEmail } from "./email";
import { sendEmail } from "./resend";

/** Pas plus d'un email de confirmation par adresse dans cet intervalle. */
export const CONFIRM_RESEND_MINUTES = 10;

export function newToken(): string {
  return randomBytes(24).toString("base64url");
}

export function oneClickUnsubscribeUrl(token: string): string {
  return `${SITE_URL}/api/newsletter/unsubscribe?token=${encodeURIComponent(token)}`;
}

export type SubscribeOutcome = "confirm_sent" | "already" | "throttled" | "unavailable";

/**
 * Inscription : crée l'abonné (ou réactive une adresse désinscrite) et envoie le lien de confirmation.
 * Une adresse déjà confirmée ne reçoit rien (« already ») ; la réponse publique ne le distingue pas.
 */
export async function subscribe(email: string, now = new Date()): Promise<SubscribeOutcome> {
  const client = db();
  const { data: existing, error } = await client.from("subscribers").select("*").eq("email", email).maybeSingle();
  if (error) return "unavailable";
  if (existing && existing.confirmed_at && !existing.unsubscribed_at) return "already";
  if (existing?.confirm_sent_at && now.getTime() - Date.parse(existing.confirm_sent_at) < CONFIRM_RESEND_MINUTES * 60_000) return "throttled";

  const token = existing?.token ?? newToken();
  const row = { email, token, confirmed_at: null, unsubscribed_at: null, confirm_sent_at: now.toISOString() };
  const { error: upErr } = existing
    ? await client.from("subscribers").update(row).eq("id", existing.id)
    : await client.from("subscribers").insert(row);
  if (upErr) return "unavailable";
  const sent = await sendEmail({ to: email, ...buildConfirmEmail(token) });
  return sent ? "confirm_sent" : "unavailable";
}

export async function confirmSubscription(token: string): Promise<boolean> {
  if (!token || token.length > 100) return false;
  const { data } = await db()
    .from("subscribers")
    .update({ confirmed_at: new Date().toISOString(), unsubscribed_at: null })
    .eq("token", token)
    .select("id");
  return Boolean(data?.length);
}

export async function unsubscribe(token: string): Promise<boolean> {
  if (!token || token.length > 100) return false;
  const { data } = await db().from("subscribers").update({ unsubscribed_at: new Date().toISOString() }).eq("token", token).select("id");
  return Boolean(data?.length);
}

export async function activeSubscribers(): Promise<{ email: string; token: string }[]> {
  const out: { email: string; token: string }[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db()
      .from("subscribers")
      .select("email, token")
      .not("confirmed_at", "is", null)
      .is("unsubscribed_at", null)
      .order("created_at")
      .range(from, from + 999);
    if (error) throw new Error(`subscribers: ${error.message}`);
    out.push(...(data ?? []));
    if (!data || data.length < 1000) return out;
  }
}
