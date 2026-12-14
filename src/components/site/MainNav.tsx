"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export const NAV = [
  { href: "/", label: "Today" },
  { href: "/today", label: "What to post" },
  { href: "/this-week", label: "This week" },
  { href: "/trends", label: "By category" },
  { href: "/c", label: "By country" },
  { href: "/api", label: "API" },
] as const;

function isCurrent(href: string, path: string | null): boolean {
  if (!path || href.includes("#")) return false;
  return href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`);
}

/** Liens de navigation ; la page en cours est à l'encre (aria-current), les autres en gris. */
export function MainNav({ path }: { path?: string | null }) {
  return (
    <ul className="tr-nav m-0 flex list-none gap-x-4 gap-y-2 sm:gap-x-6 overflow-x-auto p-0 text-sm font-semibold">
      {NAV.map((n) => (
        <li key={n.href} className="whitespace-nowrap">
          <Link href={n.href} aria-current={isCurrent(n.href, path ?? null) ? "page" : undefined}>
            {n.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Version qui lit l'adresse (sous <Suspense> : usePathname n'est connu qu'à l'exécution). */
export function MainNavLive() {
  return <MainNav path={usePathname()} />;
}
