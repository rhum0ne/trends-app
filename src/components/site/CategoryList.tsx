import Link from "next/link";
import { HeatBadge } from "@/components/HeatBadge";
import { CATEGORY_LABEL } from "@/lib/format";
import { categoryPath } from "@/lib/trends/paths";
import type { CategoryOverview } from "@/lib/trends/queries";

function todayLabel(c: CategoryOverview): string {
  if (c.today > 0) return `${c.today} today`;
  return c.recent > 0 ? `${c.recent} in 30 days` : "quiet lately";
}

/**
 * Les catégories, chacune avec son activité. `variant="chips"` : la rangée de l'accueil (catégories actives seulement) ;
 * `variant="grid"` : la page /trends (toutes, avec la tendance la plus chaude du jour).
 */
export function CategoryList({ categories, variant }: { categories: CategoryOverview[]; variant: "chips" | "grid" }) {
  if (variant === "chips") {
    const active = categories.filter((c) => c.recent > 0);
    return (
      <ul className="tr-chips">
        {active.map((c) => (
          <li key={c.category}>
            <Link href={categoryPath(c.category)} className="tr-chip">
              <b>{CATEGORY_LABEL[c.category] ?? c.category}</b>
              <span className="tr-chip-meta">{todayLabel(c)}</span>
              {c.hottest ? <HeatBadge heat={c.hottest.heat} /> : null}
            </Link>
          </li>
        ))}
      </ul>
    );
  }
  return (
    <ul className="tr-catgrid">
      {categories.map((c) => (
        <li key={c.category}>
          <Link href={categoryPath(c.category)} className="tr-cat">
            <span className="tr-cat-name">{c.category}</span>
            <span className="tr-cat-meta">{todayLabel(c)}</span>
            {c.hottest ? (
              <span className="tr-cat-top">
                <span className="min-w-0 truncate">{c.hottest.title}</span>
                <HeatBadge heat={c.hottest.heat} />
              </span>
            ) : (
              <span className="tr-cat-top tr-muted">Nothing heating up today</span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}
