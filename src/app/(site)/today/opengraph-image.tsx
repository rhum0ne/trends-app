import { connection } from "next/server";
import { ogImage } from "@/lib/og/story";
import { loadToday } from "./data";

export const alt = "What to post today on trends°";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Une image par jour : la photo et la chaleur de la tendance n° 1 de /today. */
export default async function Image() {
  await connection();
  const data = await loadToday().catch(() => null);
  return ogImage(data?.picks[0] ?? null, data ? `What to post today · ${data.dateLabel}` : undefined);
}
