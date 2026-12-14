import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { WeekView } from "@/components/site/WeekView";
import { prevWeek } from "@/lib/trends/editorial";
import { currentWeek, freshness, loadWeek, pastWeeks } from "./data";

const DESCRIPTION = "The 10 hottest topics of the week for makers, ranked by cumulative heat, with their 7-day curve and whether they are rising, peaked or fading.";

export const metadata: Metadata = {
  title: "Trending topics this week · trends°",
  description: DESCRIPTION,
  alternates: { canonical: "/this-week" },
  openGraph: { title: "Trending topics this week", description: DESCRIPTION, url: "/this-week" },
};

async function WeekContent() {
  await connection();
  const week = currentWeek();
  const [data, archive] = await Promise.all([loadWeek(week, true), pastWeeks()]);
  if (data) {
    return (
      <WeekView
        week={week}
        current
        {...data}
        note={freshness(data.lastDay)}
        prev={archive[0] ?? null}
        next={null}
        archive={archive}
      />
    );
  }
  // Lundi avant la première analyse : la semaine précédente, jamais une page vide
  const last = prevWeek(week);
  const previous = archive.length ? await loadWeek(last, false) : null;
  if (previous) {
    return (
      <WeekView
        week={last}
        current={false}
        {...previous}
        note="This week's first forecast comes out at 06:30 (Paris)"
        prev={archive[1] ?? null}
        next={null}
        archive={archive}
      />
    );
  }
  return (
    <div className="tr-wrap flex flex-col gap-4 py-16">
      <h1 className="tr-display m-0 text-[clamp(56px,10vw,128px)]">Trending topics this week</h1>
      <p className="m-0 max-w-2xl text-lg">The first forecast hasn&apos;t been published yet.</p>
      <Link href="/" className="tr-link">
        See the forecast →
      </Link>
    </div>
  );
}

/** /this-week : les 10 tendances de la semaine ISO en cours (docs/pages.md § /this-week). */
export default function ThisWeekPage() {
  return (
    <Suspense
      fallback={
        <div className="tr-wrap py-24">
          <p className="tr-muted">Loading the week…</p>
        </div>
      }
    >
      <WeekContent />
    </Suspense>
  );
}
