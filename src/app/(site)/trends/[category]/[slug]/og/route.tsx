import { connection } from "next/server";
import { getTrend } from "@/lib/trends/queries";
import { OgFontUnavailableError, ogImage } from "@/lib/og/story";

// Image 1200×630 de la tendance à une adresse stable (celle de `opengraph-image` porte une empreinte qui change
// à chaque build) : utilisée par la newsletter et la carte de lien Bluesky (docs/distribution.md).
export async function GET(_request: Request, ctx: RouteContext<"/trends/[category]/[slug]/og">) {
  const { slug } = await ctx.params;
  await connection();
  const trend = await getTrend(slug);
  if (!trend) return new Response("Not found", { status: 404 });
  let img: Response;
  try {
    img = await ogImage(trend);
  } catch (e) {
    if (e instanceof OgFontUnavailableError) return new Response("Image temporarily unavailable", { status: 503, headers: { "Retry-After": "60" } });
    throw e;
  }
  const headers = new Headers(img.headers);
  headers.set("Cache-Control", "public, max-age=600");
  return new Response(img.body, { status: 200, headers });
}
