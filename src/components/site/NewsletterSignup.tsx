import { connection } from "next/server";
import { flags } from "@/lib/env";
import { emailConfigured } from "@/lib/newsletter/resend";
import { SubscribeForm } from "./SubscribeForm";

/** La newsletter est-elle ouverte ? (drapeau lu à l'exécution, appelant sous <Suspense>) */
export function newsletterOpen(): boolean {
  return flags.newsletter() && emailConfigured();
}

/**
 * Carte sombre « tomorrow's forecast, by email » de l'accueil, seulement si la newsletter est ouverte.
 * `data-theme="night"` force les jetons night dans la carte, quel que soit le thème de la page.
 */
export async function NewsletterSignup() {
  await connection();
  if (!newsletterOpen()) return null;
  return (
    <section data-theme="night" className="tr-bigcard dark" aria-labelledby="newsletter-title">
      <span className="tr-eyebrow sm">Every morning</span>
      <h2 id="newsletter-title" className="tr-card-title">
        tomorrow&apos;s forecast, by email
      </h2>
      <p className="tr-muted m-0">The trend of the day and one way to post about it for your product. One email, before you plan your day.</p>
      <SubscribeForm />
    </section>
  );
}
