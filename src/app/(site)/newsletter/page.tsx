import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { confirmAction, unsubscribeAction } from "./actions";

export const metadata: Metadata = {
  title: "Daily forecast by email · trends°",
  robots: { index: false, follow: false },
};

const MESSAGES: Record<string, { title: string; body: string }> = {
  confirmed: { title: "you're in", body: "Your first forecast lands tomorrow morning: the trend of the day and one way to post about it." },
  unsubscribed: { title: "unsubscribed", body: "You won't get the daily forecast anymore. The site still updates every morning." },
  invalid: { title: "link expired", body: "This link doesn't work anymore. Subscribe again from the bottom of any page." },
};

async function NewsletterAction({ searchParams }: { searchParams: PageProps<"/newsletter">["searchParams"] }) {
  await connection();
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const done = MESSAGES[one(sp.done)];
  const action = one(sp.action);
  const token = one(sp.token);

  if (done) {
    return (
      <>
        <h1 className="tr-display text-5xl">{done.title}</h1>
        <p className="tr-muted m-0 max-w-prose text-lg">{done.body}</p>
        <Link href="/" className="tr-btn primary self-start">
          See today&apos;s forecast
        </Link>
      </>
    );
  }
  if ((action === "confirm" || action === "unsubscribe") && token) {
    const confirm = action === "confirm";
    return (
      <>
        <h1 className="tr-display text-5xl">{confirm ? "confirm your forecast" : "unsubscribe"}</h1>
        <p className="tr-muted m-0 max-w-prose text-lg">
          {confirm ? "One email every morning: the trend of the day and one way to post about it for your product." : "Stop the daily forecast email. You can subscribe again any time."}
        </p>
        <form action={confirm ? confirmAction : unsubscribeAction}>
          <input type="hidden" name="token" value={token} />
          <button type="submit" className={confirm ? "tr-btn primary" : "tr-btn line"}>
            {confirm ? "Confirm my subscription" : "Unsubscribe"}
          </button>
        </form>
      </>
    );
  }
  return (
    <>
      <h1 className="tr-display text-5xl">daily forecast</h1>
      <p className="tr-muted m-0 max-w-prose text-lg">Subscribe from the bottom of any page to get the trend of the day by email.</p>
    </>
  );
}

export default function NewsletterPage({ searchParams }: PageProps<"/newsletter">) {
  return (
    <section className="tr-wrap flex flex-col gap-6 py-16">
      <Suspense fallback={null}>
        <NewsletterAction searchParams={searchParams} />
      </Suspense>
    </section>
  );
}
