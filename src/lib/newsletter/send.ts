// Envoi de la newsletter du jour (docs/distribution.md), appelé par la diffusion (pipeline/distribute.ts).

import type { TrendView } from "@/lib/types";
import { buildDailyEmail, unsubscribeUrl } from "./email";
import { activeSubscribers, oneClickUnsubscribeUrl } from "./subscribers";
import { sendBatch, type OutgoingEmail } from "./resend";

export interface NewsletterReport {
  subscribers: number;
  sent: number;
  failed: number;
  subject: string | null;
}

export async function sendDailyNewsletter(trends: TrendView[]): Promise<NewsletterReport> {
  const subscribers = await activeSubscribers();
  const probe = buildDailyEmail(trends, { unsubscribe: unsubscribeUrl("x") });
  if (!probe || subscribers.length === 0) return { subscribers: subscribers.length, sent: 0, failed: 0, subject: probe?.subject ?? null };
  const messages: OutgoingEmail[] = subscribers.map((s) => ({
    to: s.email,
    ...buildDailyEmail(trends, { unsubscribe: unsubscribeUrl(s.token) })!,
    unsubscribe: { url: unsubscribeUrl(s.token), oneClickUrl: oneClickUnsubscribeUrl(s.token) },
  }));
  const { sent, failed } = await sendBatch(messages);
  return { subscribers: subscribers.length, sent, failed, subject: probe.subject };
}
