import { connection } from "next/server";
import { flags } from "@/lib/env";
import { emailConfigured } from "@/lib/newsletter/resend";
import { SubscribeForm } from "./SubscribeForm";

/** Formulaire d'inscription, seulement si la newsletter est ouverte (drapeau lu à l'exécution, sous <Suspense>). */
export async function NewsletterSignup({ variant }: { variant: "footer" | "section" }) {
  await connection();
  if (!flags.newsletter() || !emailConfigured()) return null;
  if (variant === "footer") {
    return (
      <div className="flex flex-col gap-2">
        <p className="m-0 font-bold">The forecast in your inbox, every morning.</p>
        <SubscribeForm compact />
      </div>
    );
  }
  return (
    <section className="tr-wrap tr-snap py-10" aria-labelledby="newsletter-title">
      <div className="grid items-center gap-6 md:grid-cols-[1fr_1.2fr]">
        <div className="flex flex-col gap-2">
          <h2 id="newsletter-title" className="tr-section-title">
            tomorrow&apos;s forecast, by email
          </h2>
          <p className="tr-muted m-0 text-lg">The trend of the day and one way to post about it for your product. One email, every morning, before you plan your day.</p>
        </div>
        <SubscribeForm />
      </div>
    </section>
  );
}
