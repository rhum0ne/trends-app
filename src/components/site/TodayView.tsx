import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Flag } from "@/components/Flag";
import { HeatBadge } from "@/components/HeatBadge";
import { JsonLd } from "@/components/JsonLd";
import { CategorySticker } from "@/components/Sticker";
import { ThermalImage } from "@/components/ThermalImage";
import { UptakeCta } from "./UptakeCta";
import { countryName } from "@/lib/format";
import { UPTAKE_TODAY_URL } from "@/lib/links";
import { breadcrumbJsonLd, trendListJsonLd } from "@/lib/seo/jsonld";
import { POST_STEPS, SEGMENTS, hook, segmentAngles, trendStatus, STATUS_LABEL, windowPhrase } from "@/lib/trends/editorial";
import type { TrendView } from "@/lib/types";

interface Props {
  /** Date affichée (« Dec 14, 2026 »). */
  dateLabel: string;
  /** « Updated yesterday » quand la journée n'est pas celle d'aujourd'hui. */
  updated: string | null;
  intro: string;
  picks: TrendView[];
  /** Variante pays : code ISO (FR) ; absent = monde. */
  country?: string;
  /** Pays qui ont une variante aujourd'hui (liens en bas de page). */
  countries: string[];
}

function heatIn(t: TrendView, cc?: string): number {
  if (!cc) return t.heat;
  return t.countries.find((c) => c.code === cc)?.heat ?? t.heat;
}

/** /today et /today/{pays} : les tendances encore postables, un angle par type de produit (docs/pages.md). */
export function TodayView({ dateLabel, updated, intro, picks, country, countries }: Props) {
  const place = country ? countryName(country) : null;
  const path = country ? `/today/${country.toLowerCase()}` : "/today";
  return (
    <div className="tr-wrap tr-home tr-today">
      <JsonLd data={trendListJsonLd(`What to post today${place ? ` in ${place}` : ""}, ${dateLabel}`, picks)} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Today", path: "/" },
          ...(country ? [{ name: "What to post today", path: "/today" }] : []),
          { name: place ? `What to post today in ${place}` : "What to post today" },
        ])}
      />

      <header className="flex flex-col gap-4">
        <nav aria-label="Breadcrumb" className="text-sm">
          <ol className="tr-muted m-0 flex list-none flex-wrap gap-2 p-0">
            <li>
              <Link href="/">Today</Link> /
            </li>
            {country ? (
              <li>
                <Link href="/today">What to post</Link> /
              </li>
            ) : null}
            <li aria-current="page" className="text-ink">
              {place ?? "What to post"}
            </li>
          </ol>
        </nav>
        <p className="tr-eyebrow m-0">
          Trending topics for makers{place ? ` · ${place}` : ""}
          {updated ? ` · ${updated}` : ""}
        </p>
        <h1 className="tr-display m-0 flex flex-wrap items-center gap-x-4 text-[clamp(56px,10vw,128px)]">
          {country ? <Flag code={country} size="lg" label={false} /> : null}
          <span>
            What to post today{place ? ` in ${place}` : ""}: {dateLabel}
          </span>
        </h1>
        <p className="m-0 max-w-2xl text-lg">{intro}</p>
      </header>

      {picks.length ? (
        <section className="flex flex-col gap-6" aria-label="Today's topics">
          <fieldset className="tr-segpick">
            <legend className="tr-eyebrow">I make a…</legend>
            <input type="radio" name="seg" id="seg-all" defaultChecked />
            <label htmlFor="seg-all">Anything</label>
            {SEGMENTS.map((s) => (
              <span key={s.id} className="contents">
                <input type="radio" name="seg" id={`seg-${s.id}`} />
                <label htmlFor={`seg-${s.id}`}>{s.label}</label>
              </span>
            ))}
          </fieldset>

          <ol className="m-0 flex list-none flex-col gap-6 p-0">
            {picks.map((t, i) => {
              const top = country ?? t.countries[0]?.code;
              const status = trendStatus(t);
              return (
                <li key={t.slug}>
                  <article className="tr-pick" aria-labelledby={`pick-${t.slug}`}>
                    <Link href={t.path} className="tr-pick-media" tabIndex={-1} aria-hidden="true">
                      <ThermalImage image={t.image} alt={t.title} category={t.category} className="absolute inset-0" sizes="(max-width: 860px) 100vw, 420px" priority={i === 0} />
                      <span className="absolute left-3 top-3 z-10">
                        <HeatBadge heat={heatIn(t, country)} />
                      </span>
                    </Link>
                    <div className="tr-pick-body">
                      <p className="tr-eyebrow m-0 flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span>#{i + 1}</span>
                        <CategorySticker category={t.category} />
                        {top ? (
                          <span className="inline-flex items-center gap-2">
                            <Flag code={top} size="xs" label={false} />
                            {country ? `${heatIn(t, country)}° in ${countryName(top)}` : `Hottest in ${countryName(top)}`}
                          </span>
                        ) : null}
                      </p>
                      <h2 id={`pick-${t.slug}`} className="tr-card-title normal-case">
                        <Link href={t.path} className="text-ink no-underline">
                          {t.title}
                        </Link>
                      </h2>
                      <p className="m-0 text-[17px] leading-[26px]">
                        <b>Hook:</b> {hook(t)}
                      </p>
                      {hook(t) !== t.why ? <p className="tr-muted m-0 text-sm">{t.why}</p> : null}
                      <p className={`tr-window ${status}`}>
                        <span className="tr-sr">{STATUS_LABEL[status]}. </span>
                        {windowPhrase(t)}
                      </p>
                      <ul className="tr-segs">
                        {segmentAngles(t).map((s) => (
                          <li key={s.segment} data-seg={s.segment}>
                            <b>{s.label}</b>
                            <span>
                              {s.tip}
                              {s.angle ? (
                                <>
                                  {" "}
                                  <span className="tr-muted">Start from: {s.angle.title}.</span>
                                </>
                              ) : null}
                            </span>
                          </li>
                        ))}
                      </ul>
                      <Link href={t.path} className="tr-link">
                        {t.angles.length ? `${t.angles.length} ready-to-post ideas` : "Read the trend"} →
                      </Link>
                    </div>
                  </article>
                </li>
              );
            })}
          </ol>
        </section>
      ) : null}

      <section className="flex flex-col gap-5" aria-labelledby="how-title">
        <h2 id="how-title" className="tr-section-title">
          how to turn a trend into a post
        </h2>
        <ol className="tr-steps">
          {POST_STEPS.map((s, i) => (
            <li key={s.title}>
              <span className="tr-mono tr-step-n" aria-hidden="true">
                {String(i + 1).padStart(2, "0")}
              </span>
              <b>{s.title}</b>
              <span className="tr-muted">{s.text}</span>
            </li>
          ))}
        </ol>
      </section>

      <UptakeCta
        href={UPTAKE_TODAY_URL}
        page={path}
        title="write this post with your product's numbers in upTake"
        text="Pick a topic above: upTake drafts the post for your product, with your own numbers, ready to edit and send."
      />

      <nav aria-label="More forecasts" className="flex flex-col gap-3">
        <p className="m-0 flex flex-wrap gap-x-6 gap-y-2">
          <Link href="/this-week" className="tr-link">
            Trending topics this week <ArrowRight className="inline h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </Link>
          {country ? (
            <Link href="/today" className="tr-link">
              Worldwide →
            </Link>
          ) : null}
          <Link href="/trends" className="tr-link">
            By category →
          </Link>
        </p>
        {countries.length ? (
          <ul className="tr-chips">
            {countries
              .filter((c) => c !== country)
              .map((c) => (
                <li key={c}>
                  <Link href={`/today/${c.toLowerCase()}`} className="tr-chip pr-4">
                    <Flag code={c} size="xs" label={false} />
                    {countryName(c)}
                  </Link>
                </li>
              ))}
          </ul>
        ) : null}
      </nav>
    </div>
  );
}

