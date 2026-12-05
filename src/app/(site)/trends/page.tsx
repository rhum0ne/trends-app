import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { CategoryList } from "@/components/site/CategoryList";
import { getCategoryOverview } from "@/lib/trends/queries";
import { TRENDS_BASE } from "@/lib/trends/paths";

export const metadata: Metadata = {
  title: "Trends by category · trends°",
  description: "What's heating up in gaming, tech, AI, sport, music and more, with how to post about it for your product.",
  alternates: { canonical: TRENDS_BASE },
};

async function Categories() {
  await connection();
  return <CategoryList categories={await getCategoryOverview()} variant="grid" />;
}

/** /trends : les 12 catégories, celles qui chauffent aujourd'hui d'abord (docs/pages.md § Catégories). */
export default function CategoriesPage() {
  return (
    <div className="tr-wrap flex flex-col gap-8 py-10">
      <div className="flex flex-col gap-2">
        <h1 className="tr-display m-0 text-[clamp(64px,10vw,120px)]">by category</h1>
        <p className="tr-muted m-0 max-w-2xl">Every trend we publish sits in one of twelve categories. Pick yours and see what&apos;s heating up there today and over the last 30 days.</p>
      </div>
      <Suspense fallback={<p className="tr-muted">Loading categories…</p>}>
        <Categories />
      </Suspense>
    </div>
  );
}
