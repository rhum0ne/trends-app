import { connection } from "next/server";
import { publicOrigin } from "@/lib/links";
import { getTrendPath } from "./queries";

/**
 * Anciennes adresses /t/{slug}[/card|/og] : redirection permanente vers /trends/{catégorie}/{slug}[…],
 * paramètres conservés (utm des liens déjà partagés). 404 si la tendance est masquée ou inconnue.
 */
export async function redirectLegacyTrend(request: Request, slug: string, suffix = ""): Promise<Response> {
  await connection();
  const path = await getTrendPath(slug.toLowerCase());
  if (!path) return new Response("Not found", { status: 404 });
  const target = new URL(`${path}${suffix}${new URL(request.url).search}`, publicOrigin(request.headers));
  return Response.redirect(target, 301);
}
