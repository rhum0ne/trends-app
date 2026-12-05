import { ArrowRight } from "lucide-react";
import type { TrendView } from "@/lib/types";
import { ButtonLink } from "@/components/Button";
import { HeatScale } from "@/components/HeatScale";
import { addDays, formatDay, weekdayShort } from "@/lib/format";
import { clampHeat, heatLevelIndex } from "@/lib/heat/levels";
import { HeroThermalWord } from "./HeroThermalWord";

interface Props {
  trend: TrendView;
  /** Jour de l'analyse (YYYY-MM-DD) : jour de forecast[0]. */
  day: string;
  trackedCountries: number;
  stale: boolean;
}

/** Héros de l'accueil, centré et sans photo : la tendance du jour en grand, son échelle, sa prévision. */
export function HomeHero({ trend, day, trackedCountries, stale }: Props) {
  const heat = clampHeat(trend.heat);
  const firstIn = trend.countries.filter((c) => c.rank === 1).length;
  const forecast = trend.forecast.slice(0, 5);
  return (
    <section className={`tr-hero lv${heatLevelIndex(heat)}`} aria-labelledby="hero-title">
      <p className="tr-eyebrow m-0">
        Right now · worldwide
        {firstIn > 0 && trackedCountries > 0 ? ` · #1 in ${firstIn} of ${trackedCountries} countries` : ""}
        {stale && trend.updated_at ? ` · updated ${formatDay(trend.day)}` : ""}
      </p>

      <HeroThermalWord title={trend.title} heat={heat} category={trend.category} brandSafe={trend.brand_safe} />

      <HeatScale heat={heat} className="mt-4" />

      <p className="tr-hero-why">{trend.why}</p>

      {forecast.length > 0 ? (
        <ol className="tr-hero-forecast" aria-label="5-day forecast">
          {forecast.map((v, i) => {
            const h = clampHeat(v);
            return (
              <li key={i}>
                {i === 0 ? "today" : weekdayShort(addDays(day, i)).toLowerCase()}
                <span className={`tr-mini-heat l${heatLevelIndex(h)}`}>{h}°</span>
              </li>
            );
          })}
        </ol>
      ) : null}

      <div className="flex flex-wrap justify-center gap-3">
        <ButtonLink href={`/t/${trend.slug}`} variant="primary">
          Read the trend <ArrowRight strokeWidth={1.75} aria-hidden="true" />
        </ButtonLink>
        {trend.angles.length > 0 ? (
          <ButtonLink href={`/t/${trend.slug}#angles`} variant="line">
            {trend.angles.length} {trend.angles.length === 1 ? "way" : "ways"} to post about it
          </ButtonLink>
        ) : null}
      </div>
    </section>
  );
}
