import { redirectLegacyTrend } from "@/lib/trends/legacy";

// Ancienne adresse de la carte story : 301 vers /trends/{catégorie}/{slug}/card.
export async function GET(request: Request, ctx: RouteContext<"/t/[slug]/card">) {
  const { slug } = await ctx.params;
  return redirectLegacyTrend(request, slug, "/card");
}
