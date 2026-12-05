// Envoi par Resend (déjà utilisé pour les alertes, TODO.md § Questions ouvertes). Jamais le message brut du
// service à l'écran : les appelants ne reçoivent qu'un booléen ou un compte.

import { env } from "@/lib/env";
import type { EmailMessage } from "./email";

export interface OutgoingEmail extends EmailMessage {
  to: string;
  /** En-têtes List-Unsubscribe (RFC 8058) pour la newsletter. */
  unsubscribe?: { url: string; oneClickUrl: string };
}

/** Expéditeur de la newsletter : NEWSLETTER_FROM, sinon ALERT_FROM. */
export function newsletterFrom(): string | undefined {
  return env("NEWSLETTER_FROM") ?? env("ALERT_FROM");
}

export function emailConfigured(): boolean {
  return Boolean(env("RESEND_API_KEY") && newsletterFrom());
}

function payload(m: OutgoingEmail, from: string) {
  return {
    from,
    to: [m.to],
    subject: m.subject,
    html: m.html,
    text: m.text,
    ...(m.unsubscribe
      ? { headers: { "List-Unsubscribe": `<${m.unsubscribe.oneClickUrl}>, <${m.unsubscribe.url}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } }
      : {}),
  };
}

export async function sendEmail(m: OutgoingEmail): Promise<boolean> {
  const key = env("RESEND_API_KEY");
  const from = newsletterFrom();
  if (!key || !from) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify(payload(m, from)),
      signal: AbortSignal.timeout(10_000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/** Envoi groupé (100 emails par appel au plus chez Resend). Renvoie le nombre d'emails acceptés. */
export async function sendBatch(messages: OutgoingEmail[]): Promise<{ sent: number; failed: number }> {
  const key = env("RESEND_API_KEY");
  const from = newsletterFrom();
  if (!key || !from) return { sent: 0, failed: messages.length };
  let sent = 0;
  let failed = 0;
  for (let i = 0; i < messages.length; i += 100) {
    const chunk = messages.slice(i, i + 100);
    try {
      const res = await fetch("https://api.resend.com/emails/batch", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify(chunk.map((m) => payload(m, from))),
        signal: AbortSignal.timeout(30_000),
      });
      if (res.ok) sent += chunk.length;
      else failed += chunk.length;
    } catch {
      failed += chunk.length;
    }
  }
  return { sent, failed };
}
