import { clampHeat, heatLevel, heatLevelIndex } from "@/lib/heat/levels";

const STOPS = [
  { at: 0, name: "cold", label: "0°" },
  { at: 40, name: "mild", label: "40°" },
  { at: 60, name: "warm", label: "60°" },
  { at: 75, name: "hot", label: "75°" },
  { at: 90, name: "", label: "90°+" },
] as const;

/**
 * Échelle thermique : barre heat-0 → heat-4 aux vrais seuils (docs/heat.md), libellés posés à leur seuil.
 * Avec `heat`, un curseur glisse depuis 0 jusqu'à la chaleur de la tendance et le niveau actuel passe en gras.
 */
export function HeatScale({ heat, className = "" }: { heat?: number; className?: string }) {
  const h = heat === undefined ? null : clampHeat(heat);
  const current = h === null ? -1 : heatLevelIndex(h);
  const label = h === null ? "Heat scale: cold under 40°, mild from 40°, warm from 60°, hot from 75°, scorching from 90°" : `${h}° on the heat scale: ${heatLevel(h)}`;
  return (
    <div className={`tr-scale ${className}`} role="img" aria-label={label}>
      <div className="tr-scale-bar">{h !== null ? <span className="tr-scale-mark" style={{ left: `${h}%` }} /> : null}</div>
      <div className="tr-scale-labels" aria-hidden="true">
        {STOPS.map((s, i) => (
          <span key={s.at} className={i === current ? "on" : undefined} style={i < STOPS.length - 1 ? { left: `${s.at}%` } : undefined}>
            {s.name ? <span className="nm">{s.name} </span> : null}
            {s.label}
          </span>
        ))}
      </div>
    </div>
  );
}
