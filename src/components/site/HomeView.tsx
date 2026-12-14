import Link from "next/link";
import { Suspense } from "react";
import { HomeHero } from "./HomeHero";
import { CountryList, type CountryListItem } from "./CountryList";
import { CategoryList } from "./CategoryList";
import { NewsletterSignup } from "./NewsletterSignup";
import { TrendCard } from "@/components/TrendCard";
import { TrendRow } from "@/components/TrendRow";
import { ApiSnippet } from "@/components/ApiSnippet";
import { JsonLd } from "@/components/JsonLd";
import { CATEGORY_LABEL } from "@/lib/format";
import { SITE_URL } from "@/lib/links";
import { trendListJsonLd } from "@/lib/seo/jsonld";
import type { CategoryOverview, WeeklyEntry } from "@/lib/trends/queries";
import { TRENDS_BASE } from "@/lib/trends/paths";
import type { TrendView } from "@/lib/types";

/** Cartes « also heating up » : jusqu'à 10 dans la page, la rangée n'en montre que ce qui tient (2 à 5). */
const MAX_CARDS = 10;

function rowOf(t: TrendView) {
  return {
    slug: t.slug,
    path: t.path,
    title: t.title,
    category: t.category,
    heat: t.heat,
    image: t.image,
    history: t.history.map((h) => h.heat),
    subtitle: `${CATEGORY_LABEL[t.category] ?? t.category}${t.countries.length ? ` · ${t.countries.slice(0, 3).map((c) => c.code).join(" ")}` : ""}`,
  };
}

interface Props {
  day: string;
  stale: boolean;
  top: TrendView;
  trends: TrendView[];
  weekly: WeeklyEntry[];
  /** Pays les plus chauds (8 au plus), chacun avec sa tendance la plus chaude. */
  countries: CountryListItem[];
  trackedCountries: number;
  /** Catégories et leur activité (rangée « by category »). */
  categories: CategoryOverview[];
  showNewsletter: boolean;
}

/** L'accueil, une fois les données lues (docs/pages.md § Accueil). */
export function HomeView({ day, stale, top, trends, weekly, countries, trackedCountries: tracked, categories, showNewsletter }: Props) {
  const others = trends.filter((t) => t.id !== top.id).slice(0, MAX_CARDS);
  const host = new URL(SITE_URL).host;

  return (
    <div className="tr-wrap tr-home">
      <JsonLd data={trendListJsonLd(`Today's trends, ${day}`, [top, ...trends.filter((t) => t.id !== top.id)])} />
      <HomeHero trend={top} day={day} trackedCountries={tracked} stale={stale} />

      {others.length > 0 ? (
        <section className="flex flex-col gap-5" aria-labelledby="heating-title">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 id="heating-title" className="tr-section-title">
              also heating up
            </h2>
            <span className="flex flex-wrap gap-x-5 gap-y-1">
              <Link href="/today" className="tr-link">
                What to post today →
              </Link>
              <Link href="/this-week" className="tr-link">
                See the week →
              </Link>
            </span>
          </div>
          <div className="tr-cards-row">
            {others.map((t, i) => (
              <TrendCard key={t.slug} trend={t} index={i} total={others.length} />
            ))}
          </div>
        </section>
      ) : null}

      {categories.some((c) => c.recent > 0) ? (
        <section className="flex flex-col gap-5" aria-labelledby="categories-title">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 id="categories-title" className="tr-section-title">
              by category
            </h2>
            <Link href={TRENDS_BASE} className="tr-link">
              All categories →
            </Link>
          </div>
          <CategoryList categories={categories} variant="chips" />
        </section>
      ) : null}

      {weekly.length > 0 || countries.length > 0 ? (
        <div className={`tr-split ${weekly.length > 0 && countries.length > 0 ? "" : "solo"}`}>
          {weekly.length > 0 ? (
            <section id="week" className="tr-panel scroll-mt-6" aria-labelledby="week-title">
              <div className="tr-panel-head">
                <h2 id="week-title" className="tr-panel-title">
                  this week, worldwide
                </h2>
                <Link href="/this-week" className="tr-link text-[13px]">
                  This week →
                </Link>
              </div>
              <div className="tr-list">
                {weekly.map((e) => (
                  <TrendRow key={e.view.slug} trend={rowOf(e.view)} rank={e.rank} prevRank={e.prevRank} isNew={e.prevRank === null} thumb={false} />
                ))}
              </div>
            </section>
          ) : null}

          {countries.length > 0 ? (
            <section id="countries" className="tr-panel scroll-mt-6" aria-labelledby="countries-title">
              <div className="tr-panel-head mb-0">
                <h2 id="countries-title" className="tr-panel-title">
                  by country
                </h2>
                <Link href="/c" className="tr-link text-[13px]">
                  All {tracked} →
                </Link>
              </div>
              <p className="tr-muted m-0 mb-2 text-[13px] leading-[18px]">Each country&apos;s hottest trend today.</p>
              <CountryList countries={countries} />
            </section>
          ) : null}
        </div>
      ) : null}

      <div className={`tr-split even ${showNewsletter ? "" : "solo"}`}>
        {showNewsletter ? (
          <Suspense fallback={null}>
            <NewsletterSignup />
          </Suspense>
        ) : null}
        <section id="api" className="tr-bigcard light scroll-mt-6" aria-labelledby="api-title">
          <span className="tr-eyebrow sm">For developers</span>
          <h2 id="api-title" className="tr-card-title">
            the forecast, as json
          </h2>
          <p className="tr-muted m-0">Every trend, its heat, forecast and post angles, in one call. Free with a credit to upTake.</p>
          <ApiSnippet
            request={`curl ${host}/api/v1/trends/top`}
            response={{ title: top.title, heat: top.heat, heat_level: top.heat_level, forecast: top.forecast }}
          />
          <Link href="/api" className="tr-link">
            Read the API docs →
          </Link>
        </section>
      </div>
    </div>
  );
}
