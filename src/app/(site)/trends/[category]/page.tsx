import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { TrendCard } from "@/components/TrendCard";
import { TrendRow } from "@/components/TrendRow";
import { JsonLd } from "@/components/JsonLd";
import { CATEGORY_LABEL, formatDay } from "@/lib/format";
import { categoryPath, isCategory, TRENDS_BASE } from "@/lib/trends/paths";
import { CATEGORY_INDEX_MIN, CATEGORY_WINDOW_DAYS, getCategoryTrends, getDailyTrends, getWeekly } from "@/lib/trends/queries";
import { trendListJsonLd } from "@/lib/seo/jsonld";
import type { TrendView } from "@/lib/types";

function label(category: string): string {
  return CATEGORY_LABEL[category] ?? category;
}

export async function generateMetadata({ params }: PageProps<"/trends/[category]">): Promise<Metadata> {
  const { category } = await params;
  if (!isCategory(category)) return { title: "Category not found · trends°", robots: { index: false } };
  const recent = await getCategoryTrends(category);
  const name = label(category);
  return {
    title: `${name} trends today · trends°`,
    description: `What's heating up in ${name.toLowerCase()} right now, how long it should last, and how to post about it for your product.`,
    alternates: { canonical: categoryPath(category) },
    // Page presque vide : noindex tant que la catégorie n'a pas assez de tendances sur 30 jours
    robots: recent.length >= CATEGORY_INDEX_MIN ? { index: true, follow: true } : { index: false, follow: true },
  };
}

function rowOf(t: TrendView, subtitle: string, heat = t.heat) {
  return { slug: t.slug, path: t.path, title: t.title, category: t.category, heat, image: t.image, history: t.history.map((h) => h.heat), subtitle };
}

async function CategoryContent({ category }: { category: string }) {
  await connection();
  if (!isCategory(category)) notFound();
  const [{ trends: daily }, recent, weekly] = await Promise.all([getDailyTrends(), getCategoryTrends(category), getWeekly({ limit: 100 })]);
  const today = daily.filter((t) => t.url_category === category);
  const todayIds = new Set(today.map((t) => t.id));
  const earlier = recent.filter((t) => !todayIds.has(t.id));
  const week = weekly.entries.filter((e) => e.view.url_category === category).slice(0, 8);
  const name = label(category);

  return (
    <>
      <JsonLd data={trendListJsonLd(`${name} trends`, [...today, ...earlier])} />
      <div className="flex flex-col gap-6">
        <nav aria-label="Breadcrumb" className="text-sm">
          <ol className="tr-muted m-0 flex list-none flex-wrap gap-2 p-0">
            <li>
              <Link href="/">Today</Link> /
            </li>
            <li>
              <Link href={TRENDS_BASE}>Categories</Link> /
            </li>
            <li aria-current="page" className="text-ink">
              {name}
            </li>
          </ol>
        </nav>

        <header className="flex flex-col gap-2">
          <p className="tr-eyebrow m-0">
            Category · {today.length} heating up today · {recent.length} in {CATEGORY_WINDOW_DAYS} days
          </p>
          <h1 className="tr-display m-0 text-[clamp(72px,12vw,160px)]">{category}</h1>
        </header>
      </div>

      <section className="flex flex-col gap-5" aria-labelledby="cat-today">
        <h2 id="cat-today" className="tr-section-title">
          today
        </h2>
        {today.length ? (
          <div className="tr-cards-grid">
            {today.map((t, i) => (
              <TrendCard key={t.slug} trend={t} index={i} total={today.length} />
            ))}
          </div>
        ) : (
          <p className="tr-muted m-0">
            Nothing in {name.toLowerCase()} is heating up today. <Link href="/">See today&apos;s forecast →</Link>
          </p>
        )}
      </section>

      {week.length || earlier.length ? (
        <div className={`tr-split ${week.length && earlier.length ? "" : "solo"}`}>
          {week.length ? (
            <section className="tr-panel" aria-labelledby="cat-week">
              <div className="tr-panel-head">
                <h2 id="cat-week" className="tr-panel-title">
                  this week
                </h2>
                <span className="tr-eyebrow sm">7-day heat</span>
              </div>
              <div className="tr-list">
                {week.map((e, i) => (
                  <TrendRow key={e.view.slug} trend={rowOf(e.view, name)} rank={i + 1} thumb={false} />
                ))}
              </div>
            </section>
          ) : null}
          {earlier.length ? (
            <section className="tr-panel" aria-labelledby="cat-earlier">
              <div className="tr-panel-head">
                <h2 id="cat-earlier" className="tr-panel-title">
                  last {CATEGORY_WINDOW_DAYS} days
                </h2>
                <span className="tr-eyebrow sm">Last measured</span>
              </div>
              <div className="tr-list">
                {earlier.map((t) => (
                  <TrendRow key={t.slug} trend={rowOf(t, `Last seen ${formatDay(t.day)}`)} thumb={false} />
                ))}
              </div>
            </section>
          ) : null}
        </div>
      ) : null}

      <p className="m-0">
        <Link href={TRENDS_BASE} className="tr-link">
          All categories →
        </Link>
      </p>
    </>
  );
}

async function FromParams({ params }: { params: PageProps<"/trends/[category]">["params"] }) {
  const { category } = await params;
  return <CategoryContent category={category} />;
}

/** /trends/{catégorie} : les tendances du jour, de la semaine et des 30 derniers jours d'une catégorie. */
export default function CategoryPage({ params }: PageProps<"/trends/[category]">) {
  return (
    <div className="tr-wrap tr-home">
      <Suspense fallback={<p className="tr-muted">Loading the category…</p>}>
        <FromParams params={params} />
      </Suspense>
    </div>
  );
}
