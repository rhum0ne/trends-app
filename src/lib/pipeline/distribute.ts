// Diffusion quotidienne (docs/distribution.md) : newsletter et posts Bluesky, Mastodon et Threads, une fois par jour et par canal.
// Lancée par le superviseur après l'analyse réussie du jour. La ligne `distributions` (clé day + channel) sert
// de verrou : un canal déjà tenté ce jour-là n'est jamais relancé automatiquement (pas de double envoi).

import { db } from "@/lib/supabase/server";
import type { Json } from "@/lib/supabase/database.types";
import { flags } from "@/lib/env";
import { readDayUncached } from "@/lib/trends/queries";
import { sendDailyNewsletter } from "@/lib/newsletter/send";
import { emailConfigured } from "@/lib/newsletter/resend";
import { blueskyConfigured, postToBluesky } from "@/lib/social/bluesky";
import { mastodonConfigured, postToMastodon } from "@/lib/social/mastodon";
import { postToThreads, threadsConfigured } from "@/lib/social/threads";

export type Channel = "newsletter" | "bluesky" | "mastodon" | "threads";

export interface DistributeReport {
  day: string;
  channels: Partial<Record<Channel, { status: "ok" | "failed" | "skipped"; detail?: Record<string, unknown> }>>;
}

/** Réserve le canal pour la journée ; false si une diffusion a déjà été tentée. */
async function claim(day: string, channel: Channel): Promise<boolean> {
  const { error } = await db().from("distributions").insert({ day, channel });
  return !error;
}

async function finish(day: string, channel: Channel, status: "ok" | "failed", detail: Record<string, unknown>): Promise<void> {
  await db().from("distributions").update({ status, detail: detail as Json, finished_at: new Date().toISOString() }).eq("day", day).eq("channel", channel);
}

export function enabledChannels(): Channel[] {
  const out: Channel[] = [];
  if (flags.newsletter() && emailConfigured()) out.push("newsletter");
  if (flags.blueskyPosts() && blueskyConfigured()) out.push("bluesky");
  if (flags.mastodonPosts() && mastodonConfigured()) out.push("mastodon");
  if (flags.threadsPosts() && threadsConfigured()) out.push("threads");
  return out;
}

export async function distribute(day: string): Promise<DistributeReport> {
  const report: DistributeReport = { day, channels: {} };
  // Canaux déjà tentés aujourd'hui : rien à relire (le superviseur passe toutes les 5 minutes)
  const { data: done } = await db().from("distributions").select("channel").eq("day", day);
  const tried = new Set((done ?? []).map((d) => d.channel));
  const channels = enabledChannels().filter((c) => !tried.has(c));
  if (channels.length === 0) return report;
  // Seulement les tendances encore valides du jour ; rien à dire = rien à envoyer
  const now = Date.now();
  const trends = (await readDayUncached(day)).filter((t) => Date.parse(t.expires_at) > now);
  const top = trends.find((t) => t.is_top) ?? trends[0];
  if (!top) return report;

  for (const channel of channels) {
    if (!(await claim(day, channel))) {
      report.channels[channel] = { status: "skipped" };
      continue;
    }
    try {
      if (channel === "newsletter") {
        const out = await sendDailyNewsletter(trends);
        const status = out.failed > 0 && out.sent === 0 && out.subscribers > 0 ? "failed" : "ok";
        await finish(day, channel, status, { ...out });
        report.channels.newsletter = { status, detail: { ...out } };
      } else {
        const detail =
          channel === "bluesky"
            ? { uri: (await postToBluesky(top)).uri }
            : channel === "mastodon"
              ? { url: (await postToMastodon(top, day)).url }
              : { id: (await postToThreads(top)).id };
        await finish(day, channel, "ok", { ...detail, slug: top.slug });
        report.channels[channel] = { status: "ok", detail };
      }
    } catch (e) {
      const detail = { error: (e as Error).message.slice(0, 300) };
      await finish(day, channel, "failed", detail);
      report.channels[channel] = { status: "failed", detail };
    }
  }
  return report;
}
