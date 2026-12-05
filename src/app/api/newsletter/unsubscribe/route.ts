import { connection } from "next/server";
import { hasDb } from "@/lib/supabase/server";
import { unsubscribe } from "@/lib/newsletter/subscribers";

// Désinscription en un clic depuis le client mail (RFC 8058, en-tête List-Unsubscribe-Post).
// Le lien visible dans l'email mène à /newsletter, qui demande un clic (les robots qui suivent les liens
// ne désinscrivent personne).
export async function POST(request: Request) {
  await connection();
  const token = new URL(request.url).searchParams.get("token") ?? "";
  if (!hasDb()) return new Response(null, { status: 503 });
  await unsubscribe(token);
  return new Response(null, { status: 200 });
}
