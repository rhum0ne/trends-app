import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { HomeView } from "@/components/site/HomeView";
import type { CountryListItem } from "@/components/site/CountryList";
import { newsletterOpen } from "@/components/site/NewsletterSignup";
import { EmptyForecast } from "@/components/site/EmptyForecast";
import { getCategoryOverview, getCountries, getDailyTrends, getTodayRuns, getWeekly } from "@/lib/trends/queries";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const MAX_COUNTRIES = 8;

async function HomeContent() {
  await connection();
  const [{ day, stale, trends }, countriesRes, weekly, categories] = await Promise.all([getDailyTrends(), getCountries(), getWeekly({ limit: 8 }), getCategoryOverview()]);
  const top = trends.find((t) => t.is_top) ?? trends[0];
  if (!top || !day) return <EmptyForecast runs={await getTodayRuns()} now={new Date()} />;
  const countries: CountryListItem[] = countriesRes.countries
    .filter((c): c is typeof c & { trend: NonNullable<typeof c.trend> } => c.trend !== null)
    .slice(0, MAX_COUNTRIES)
    .map((c) => ({ code: c.code, name: c.name, trend: c.trend }));
  return (
    <HomeView
      day={day}
      stale={stale}
      top={top}
      trends={trends}
      weekly={weekly.entries}
      countries={countries}
      trackedCountries={countriesRes.countries.length}
      categories={categories}
      showNewsletter={newsletterOpen()}
    />
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="tr-wrap py-24">
          <p className="tr-muted">Loading today&apos;s forecast…</p>
        </div>
      }
    >
      <HomeContent />
    </Suspense>
  );
}
