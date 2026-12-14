import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { WeekView } from "@/components/site/WeekView";
import { compareWeeks, nextWeek, parseWeekSlug, prevWeek, sameWeek, weekRangeLabel } from "@/lib/trends/editorial";
import { currentWeek, firstWeek, loadWeek } from "../data";

export async function generateMetadata({ params }: PageProps<"/this-week/[week]">): Promise<Metadata> {
  const { week } = await params;
  const w = parseWeekSlug(week);
  if (!w) return { title: "Week not found · trends°", robots: { index: false } };
  const title = `Trending topics, week ${w.week} of ${w.year} · trends°`;
  return {
    title,
    description: `The 10 hottest topics for makers in week ${w.week} of ${w.year} (${weekRangeLabel(w)}), ranked by cumulative heat.`,
    alternates: { canonical: `/this-week/${week}` },
    openGraph: { title: title.replace(" · trends°", ""), url: `/this-week/${week}` },
  };
}

async function PastWeek({ params }: { params: PageProps<"/this-week/[week]">["params"] }) {
  const { week } = await params;
  const w = parseWeekSlug(week);
  if (!w) notFound();
  await connection();
  const cur = currentWeek();
  if (sameWeek(w, cur)) redirect("/this-week");
  if (compareWeeks(w, cur) > 0) notFound();
  const [data, first] = await Promise.all([loadWeek(w, false), firstWeek()]);
  if (!data) notFound();
  const prev = prevWeek(w);
  return (
    <WeekView
      week={w}
      current={false}
      {...data}
      note={null}
      prev={first && compareWeeks(prev, first) >= 0 ? prev : null}
      next={nextWeek(w)}
      archive={[]}
    />
  );
}

/** /this-week/{yyyy}-w{ww} : une page figée par semaine passée, indexable (docs/pages.md § /this-week). */
export default function PastWeekPage({ params }: PageProps<"/this-week/[week]">) {
  return (
    <Suspense
      fallback={
        <div className="tr-wrap py-24">
          <p className="tr-muted">Loading the week…</p>
        </div>
      }
    >
      <PastWeek params={params} />
    </Suspense>
  );
}
