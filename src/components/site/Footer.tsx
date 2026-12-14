import Link from "next/link";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ReportDialog } from "./ReportDialog";
import { UptakeMark } from "@/components/UptakeMark";
import { GOOGLE_TRENDS_URL, PEXELS_URL, UPTAKE_URL } from "@/lib/links";

/** Pied de page sur une ligne : logo et accroche ; attributions, RSS, signalement, thème, « Powered by upTake ». */
export function Footer() {
  return (
    <footer className="tr-footer mt-16">
      <div className="tr-wrap flex flex-wrap items-center justify-between gap-x-8 gap-y-4 py-8 text-[13px] text-ink-muted">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <Logo size={28} />
          <span>The internet&apos;s weather report, for makers.</span>
        </div>
        <ul className="m-0 flex list-none flex-wrap items-center gap-x-5 gap-y-2 p-0">
          <li>
            <Link href="/today">What to post today</Link>
          </li>
          <li>
            <Link href="/this-week">This week</Link>
          </li>
          <li>
            Data:{" "}
            <a href={GOOGLE_TRENDS_URL} target="_blank" rel="noopener">
              Google Trends
            </a>{" "}
            · Photos:{" "}
            <a href={PEXELS_URL} target="_blank" rel="noopener">
              Pexels
            </a>
          </li>
          <li>
            <a href="/feed.xml">RSS</a>
          </li>
          <li>
            <ReportDialog variant="text" />
          </li>
          <li>
            <ThemeToggle variant="text" />
          </li>
          <li>
            <a href={UPTAKE_URL} target="_blank" rel="noopener" className="inline-flex items-center gap-2 font-semibold text-ink!">
              <UptakeMark size={18} />
              Powered by upTake
            </a>
          </li>
        </ul>
      </div>
    </footer>
  );
}
