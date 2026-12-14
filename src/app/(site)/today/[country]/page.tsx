import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { TodayView } from "@/components/site/TodayView";
import { countryName } from "@/lib/format";
import { countryIndexable, loadToday, titleDate, todayCountries } from "../data";

function validCode(code: string): string | null {
  const c = code.toUpperCase();
  if (!/^[A-Z]{2}$/.test(c)) return null;
  return countryName(c) !== c ? c : null;
}

export async function generateMetadata({ params }: PageProps<"/today/[country]">): Promise<Metadata> {
  await connection();
  const { country } = await params;
  const cc = validCode(country);
  if (!cc) return { title: "Country not found · trends°", robots: { index: false } };
  const [date, indexable] = await Promise.all([titleDate(), countryIndexable(cc)]);
  const name = countryName(cc);
  const path = `/today/${cc.toLowerCase()}`;
  return {
    title: `What to post today in ${name}: ${date}${name.length < 14 ? " · trends°" : ""}`,
    description: `Trending topics in ${name} for makers: what is still rising today, how long it should last, and a post angle per product type.`,
    alternates: { canonical: path },
    openGraph: { title: `What to post today in ${name}: ${date}`, url: path },
    robots: indexable ? { index: true, follow: true } : { index: false, follow: true },
  };
}

async function CountryToday({ params }: { params: PageProps<"/today/[country]">["params"] }) {
  const { country } = await params;
  const cc = validCode(country);
  if (!cc) notFound();
  await connection();
  const [data, countries] = await Promise.all([loadToday(cc), todayCountries(12)]);
  // Rien de généré pour un pays sans données du jour
  if (!data) notFound();
  return <TodayView {...data} country={cc} countries={countries} />;
}

/** /today/{pays} : la même page, classée par la chaleur dans le pays (docs/pages.md § /today). */
export default function CountryTodayPage({ params }: PageProps<"/today/[country]">) {
  return (
    <Suspense
      fallback={
        <div className="tr-wrap py-24">
          <p className="tr-muted">Loading today&apos;s topics…</p>
        </div>
      }
    >
      <CountryToday params={params} />
    </Suspense>
  );
}
