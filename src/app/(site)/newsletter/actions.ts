"use server";

import { redirect } from "next/navigation";
import { confirmSubscription, unsubscribe } from "@/lib/newsletter/subscribers";

// Confirmation et désinscription : un clic sur un bouton (POST), jamais au simple chargement du lien,
// pour que les robots des messageries qui ouvrent les liens ne confirment ni ne désinscrivent personne.
export async function confirmAction(formData: FormData) {
  const ok = await confirmSubscription(String(formData.get("token") ?? ""));
  redirect(`/newsletter?done=${ok ? "confirmed" : "invalid"}`);
}

export async function unsubscribeAction(formData: FormData) {
  const ok = await unsubscribe(String(formData.get("token") ?? ""));
  redirect(`/newsletter?done=${ok ? "unsubscribed" : "invalid"}`);
}
