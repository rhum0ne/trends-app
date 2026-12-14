import { connection } from "next/server";
import { ogImage } from "@/lib/og/story";
import { currentWeek, loadWeek } from "./data";

export const alt = "Trending topics this week on trends°";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** La photo de la n° 1 de la semaine en cours. */
export default async function Image() {
  await connection();
  const w = currentWeek();
  const data = await loadWeek(w, true).catch(() => null);
  return ogImage(data?.entries[0]?.view ?? null, data ? `Trending this week · week ${w.week}` : undefined);
}
