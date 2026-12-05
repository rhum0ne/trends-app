import { connection } from "next/server";
import { hasDb } from "@/lib/supabase/server";
import { addDays, parisToday } from "@/lib/format";
import { getDailyTrends, getLastAnalysisAt } from "@/lib/trends/queries";
import { buildRss } from "@/lib/feed/rss";

// Flux RSS : les tendances des 14 derniers jours (lectures en cache, tag `trends`). Fermé en phase 0 par proxy.ts.
export async function GET() {
  await connection();
  if (!hasDb()) return new Response("Feed unavailable", { status: 503 });
  const today = parisToday();
  let xml: string;
  try {
    const days = await Promise.all(Array.from({ length: 14 }, (_, i) => getDailyTrends({ day: addDays(today, -i) })));
    xml = buildRss(days.flatMap((d) => d.trends), await getLastAnalysisAt());
  } catch {
    // Jamais le message brut d'un service à l'écran (CLAUDE.md § 9)
    return new Response("Feed unavailable", { status: 503, headers: { "Retry-After": "300" } });
  }
  return new Response(xml, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8", "Cache-Control": "public, max-age=600" },
  });
}
