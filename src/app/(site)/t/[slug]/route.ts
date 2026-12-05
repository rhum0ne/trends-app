import { redirectLegacyTrend } from "@/lib/trends/legacy";

// Ancienne adresse d'une tendance : 301 vers /trends/{catégorie}/{slug} (docs/pages.md § Adresses).
export async function GET(request: Request, ctx: RouteContext<"/t/[slug]">) {
  const { slug } = await ctx.params;
  return redirectLegacyTrend(request, slug);
}
