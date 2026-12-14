"use client";

import type { ReactNode } from "react";

/**
 * Lien sortant vers upTake qui envoie l'événement `uptake_cta_clicked` (avec la page, rien de personnel) à PostHog,
 * s'il est chargé (CLAUDE.md § 4). La mesure ne retient jamais la navigation et ne casse jamais le lien.
 */
export function TrackedLink({ href, page, className, children }: { href: string; page: string; className?: string; children: ReactNode }) {
  return (
    <a
      href={href}
      className={className}
      target="_blank"
      rel="noopener"
      onClick={() => {
        import("posthog-js")
          .then(({ default: posthog }) => {
            if ((posthog as unknown as { __loaded?: boolean }).__loaded) posthog.capture("uptake_cta_clicked", { page });
          })
          .catch(() => {
            /* la mesure ne doit jamais casser la page */
          });
      }}
    >
      {children}
    </a>
  );
}
