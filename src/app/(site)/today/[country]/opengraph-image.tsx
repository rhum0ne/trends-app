import { connection } from "next/server";
import { ogImage } from "@/lib/og/story";
import { countryName } from "@/lib/format";
import { loadToday } from "../data";

export const alt = "What to post today on trends°";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ country: string }> }) {
  await connection();
  const cc = (await params).country.toUpperCase();
  const data = /^[A-Z]{2}$/.test(cc) ? await loadToday(cc).catch(() => null) : null;
  return ogImage(data?.picks[0] ?? null, data ? `What to post today in ${countryName(cc)}` : undefined);
}
