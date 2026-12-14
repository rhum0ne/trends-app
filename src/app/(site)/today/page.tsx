import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { TodayView } from "@/components/site/TodayView";
import { loadToday, titleDate, todayCountries } from "./data";

const DESCRIPTION =
  "Trending topics for makers: what is still rising today, how long it should last, and one post angle for a SaaS, an app, a game or a shop.";

export async function generateMetadata(): Promise<Metadata> {
  await connection();
  const date = await titleDate();
  return {
    title: `What to post today: ${date} · trends°`,
    description: DESCRIPTION,
    alternates: { canonical: "/today" },
    openGraph: { title: `What to post today: ${date}`, description: DESCRIPTION, url: "/today" },
  };
}

async function TodayContent() {
  await connection();
  const [data, countries] = await Promise.all([loadToday(), todayCountries(12)]);
  if (!data) {
    return (
      <div className="tr-wrap flex flex-col gap-4 py-16">
        <h1 className="tr-display m-0 text-[clamp(56px,10vw,128px)]">What to post today</h1>
        <p className="m-0 max-w-2xl text-lg">The first forecast hasn&apos;t been published yet.</p>
        <Link href="/" className="tr-link">
          See the forecast →
        </Link>
      </div>
    );
  }
  return <TodayView {...data} countries={countries} />;
}

/** /today : « What to post today: trending topics for makers » (docs/pages.md § /today). */
export default function TodayPage() {
  return (
    <Suspense
      fallback={
        <div className="tr-wrap py-24">
          <p className="tr-muted">Loading today&apos;s topics…</p>
        </div>
      }
    >
      <TodayContent />
    </Suspense>
  );
}
