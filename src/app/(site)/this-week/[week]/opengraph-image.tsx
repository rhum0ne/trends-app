import { connection } from "next/server";
import { ogImage } from "@/lib/og/story";
import { parseWeekSlug } from "@/lib/trends/editorial";
import { loadWeek } from "../data";

export const alt = "Trending topics of the week on trends°";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ week: string }> }) {
  await connection();
  const w = parseWeekSlug((await params).week);
  const data = w ? await loadWeek(w, false).catch(() => null) : null;
  return ogImage(data?.entries[0]?.view ?? null, data && w ? `Trending in week ${w.week} of ${w.year}` : undefined);
}
