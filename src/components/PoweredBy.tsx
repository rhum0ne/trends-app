import { UPTAKE_URL } from "@/lib/links";
import { UptakeMark } from "./UptakeMark";

/** Pastille « Powered by upTake », sur chaque page (CLAUDE.md § 2). */
export function PoweredBy({ className = "" }: { className?: string }) {
  return (
    <a className={`tr-powered ${className}`} href={UPTAKE_URL} target="_blank" rel="noopener">
      <UptakeMark size={22} />
      <span>
        Powered by <b>upTake</b>
      </span>
    </a>
  );
}
