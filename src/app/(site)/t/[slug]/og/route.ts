import { redirectLegacyTrend } from "@/lib/trends/legacy";

// Ancienne adresse de l'image 1200×630 (emails et posts déjà envoyés) : 301 vers /trends/{catégorie}/{slug}/og.
export async function GET(request: Request, ctx: RouteContext<"/t/[slug]/og">) {
  const { slug } = await ctx.params;
  return redirectLegacyTrend(request, slug, "/og");
}
