import Link from "next/link";
import { Flag } from "@/components/Flag";
import { HeatBadge } from "@/components/HeatBadge";

export interface CountryListItem {
  code: string;
  name: string;
  trend: { slug: string; title: string; heat: number };
}

/** « by country » : les pays les plus chauds, chacun avec sa tendance la plus chaude du jour. */
export function CountryList({ countries }: { countries: CountryListItem[] }) {
  return (
    <ul className="tr-clist">
      {countries.map((c) => (
        <li key={c.code}>
          <Link href={`/c/${c.code.toLowerCase()}`} className="tr-crow" aria-label={`${c.name}: ${c.trend.title}, ${c.trend.heat} degrees`}>
            <Flag code={c.code} size="sm" label={false} />
            <span className="nm">
              <b>{c.name}</b>
              <span>{c.trend.title}</span>
            </span>
            <HeatBadge heat={c.trend.heat} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
