import { PenLine } from "lucide-react";
import { TrackedLink } from "./TrackedLink";
import { UptakeMark } from "@/components/UptakeMark";

/**
 * Bloc d'appel vers upTake en bas de /today et /this-week : carte sombre (jetons night forcés), un seul bouton
 * principal sur l'écran. `page` : nom de la page dans l'événement `uptake_cta_clicked`.
 */
export function UptakeCta({ href, page, title, text }: { href: string; page: string; title: string; text: string }) {
  return (
    <section data-theme="night" className="tr-bigcard dark" aria-labelledby="uptake-cta-title">
      <span className="tr-eyebrow sm inline-flex items-center gap-2">
        <UptakeMark size={16} />
        upTake
      </span>
      <h2 id="uptake-cta-title" className="tr-card-title">
        {title}
      </h2>
      <p className="tr-muted m-0 max-w-2xl">{text}</p>
      <p className="m-0">
        <TrackedLink href={href} page={page} className="tr-btn primary">
          <PenLine strokeWidth={1.75} aria-hidden="true" />
          Write it in upTake
        </TrackedLink>
      </p>
    </section>
  );
}
