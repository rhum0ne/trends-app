import Link from "next/link";
import { HeatBadge } from "@/components/HeatBadge";
import { JsonLd } from "@/components/JsonLd";
import { WeekCurve } from "@/components/WeekCurve";
import { UptakeCta } from "./UptakeCta";
import { CATEGORY_LABEL, countryName } from "@/lib/format";
import { UPTAKE_WEEK_URL } from "@/lib/links";
import { breadcrumbJsonLd, trendListJsonLd } from "@/lib/seo/jsonld";
import { STATUS_LABEL, weekRangeLabel, weekSlug, weekStatus, type IsoWeek } from "@/lib/trends/editorial";
import type { IsoWeekEntry } from "@/lib/trends/queries";

interface Props {
  week: IsoWeek;
  /** true : semaine en cours (/this-week) ; false : page figée d'une semaine passée. */
  current: boolean;
  entries: IsoWeekEntry[];
  /** Indice (0 = lundi) du dernier jour mesuré de la semaine. */
  lastIdx: number;
  summary: string;
  /** Mention affichée sous le titre (« Updated yesterday », ou la semaine montrée à la place de celle en cours). */
  note: string | null;
  prev: IsoWeek | null;
  next: IsoWeek | null;
  /** Semaines passées (archive), la plus récente d'abord ; seulement sur /this-week. */
  archive: IsoWeek[];
}

export function weekPath(w: IsoWeek): string {
  return `/this-week/${weekSlug(w)}`;
}

/** /this-week et /this-week/{yyyy}-w{ww} (docs/pages.md § /this-week). */
export function WeekView({ week, current, entries, lastIdx, summary, note, prev, next, archive }: Props) {
  const range = weekRangeLabel(week);
  const name = current ? "Trending topics this week" : `Trending topics, week ${week.week} of ${week.year}`;
  const path = current ? "/this-week" : weekPath(week);
  return (
    <div className="tr-wrap tr-home">
      <JsonLd data={trendListJsonLd(`${name} (${range})`, entries.map((e) => e.view))} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Today", path: "/" },
          ...(current ? [] : [{ name: "This week", path: "/this-week" }]),
          { name: current ? "This week" : `Week ${week.week}, ${week.year}` },
        ])}
      />

      <header className="flex flex-col gap-4">
        <nav aria-label="Breadcrumb" className="text-sm">
          <ol className="tr-muted m-0 flex list-none flex-wrap gap-2 p-0">
            <li>
              <Link href="/">Today</Link> /
            </li>
            {current ? null : (
              <li>
                <Link href="/this-week">This week</Link> /
              </li>
            )}
            <li aria-current="page" className="text-ink">
              {current ? "This week" : `Week ${week.week}`}
            </li>
          </ol>
        </nav>
        <p className="tr-eyebrow m-0">
          Week {week.week} · {range}
          {note ? ` · ${note}` : ""}
        </p>
        <h1 className="tr-display m-0 text-[clamp(56px,10vw,128px)]">{current ? "Trending topics this week" : `Trending topics, week ${week.week}`}</h1>
        <p className="m-0 max-w-2xl text-lg">{summary}</p>
      </header>

      {entries.length ? (
        <section className="tr-panel" aria-labelledby="week-chart">
          <div className="tr-panel-head">
            <h2 id="week-chart" className="tr-panel-title">
              top {entries.length}
            </h2>
            <span className="tr-eyebrow sm">Cumulative heat · Mon → Sun</span>
          </div>
          <ol className="m-0 flex list-none flex-col gap-[2px] p-0">
            {entries.map((e) => {
              const status = weekStatus(e.days, lastIdx);
              const v = e.view;
              return (
                <li key={v.slug}>
                  <Link href={v.path} className="tr-wrow">
                    <span className="tr-rank">{e.rank}</span>
                    <span className="tr-name">
                      <b>{v.title}</b>
                      <span>
                        {CATEGORY_LABEL[v.category] ?? v.category}
                        {v.countries[0] ? ` · ${countryName(v.countries[0].code)}` : ""}
                      </span>
                    </span>
                    <WeekCurve days={e.days} label={`${v.title}, heat this week`} />
                    <span className={`tr-status ${status}`}>{STATUS_LABEL[status]}</span>
                    <span className="flex flex-col items-end gap-1">
                      <HeatBadge heat={e.peak} />
                      <span className="tr-eyebrow sm">peak</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </section>
      ) : null}

      <nav aria-label="Other weeks" className="flex flex-wrap gap-x-6 gap-y-2">
        {prev ? (
          <Link href={weekPath(prev)} className="tr-link">
            ← Week {prev.week}, {prev.year}
          </Link>
        ) : null}
        {next ? (
          <Link href={current ? "/this-week" : weekPath(next)} className="tr-link">
            Week {next.week}, {next.year} →
          </Link>
        ) : null}
        {current ? null : (
          <Link href="/this-week" className="tr-link">
            This week →
          </Link>
        )}
        <Link href="/today" className="tr-link">
          What to post today →
        </Link>
      </nav>

      <UptakeCta
        href={UPTAKE_WEEK_URL}
        page={path}
        title="turn this week's topics into posts"
        text="upTake drafts the post for your product from any trend of the week, with your own numbers, ready to edit and send."
      />

      {archive.length ? (
        <section id="archive" className="flex scroll-mt-6 flex-col gap-4" aria-labelledby="archive-title">
          <h2 id="archive-title" className="tr-section-title">
            past weeks
          </h2>
          <ul className="tr-chips">
            {archive.map((w) => (
              <li key={weekSlug(w)}>
                <Link href={weekPath(w)} className="tr-chip pr-4">
                  Week {w.week}
                  <span className="tr-chip-meta">{weekRangeLabel(w)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
