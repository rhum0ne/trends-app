import { heatVar } from "@/lib/heat/levels";

const LETTERS = ["M", "T", "W", "T", "F", "S", "S"];
const W = 168;
const H = 48;
const PAD = { l: 6, r: 6, t: 6, b: 14 };

/**
 * Courbe d'une semaine ISO, écrite à la main (CLAUDE.md § 4) : 7 jours, lundi → dimanche. Un jour sans mesure
 * (à venir, ou tendance absente) coupe le trait ; le dernier point a la couleur de sa chaleur.
 */
export function WeekCurve({ days, label }: { days: (number | null)[]; label: string }) {
  const x = (i: number) => PAD.l + (i * (W - PAD.l - PAD.r)) / 6;
  const y = (h: number) => PAD.t + ((100 - Math.max(0, Math.min(100, h))) * (H - PAD.t - PAD.b)) / 100;
  let d = "";
  let pen = false;
  days.forEach((v, i) => {
    if (v === null) {
      pen = false;
      return;
    }
    d += `${pen ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)} `;
    pen = true;
  });
  const lastIdx = days.reduce<number>((m, v, i) => (v !== null ? i : m), -1);
  const summary = `${label}: ${days.map((v, i) => `${["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][i]} ${v === null ? "no data" : `${v}°`}`).join(", ")}`;
  return (
    <svg className="tr-weekcurve" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={summary}>
      <line x1={PAD.l} x2={W - PAD.r} y1={y(60)} y2={y(60)} stroke="var(--line)" strokeDasharray="2 4" />
      {d ? <path d={d.trim()} fill="none" stroke="var(--ink)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /> : null}
      {days.map((v, i) =>
        v !== null && days[i - 1] == null && days[i + 1] == null && i !== lastIdx ? <circle key={i} cx={x(i)} cy={y(v)} r="2" fill="var(--ink)" /> : null,
      )}
      {lastIdx >= 0 ? <circle cx={x(lastIdx)} cy={y(days[lastIdx] as number)} r="4" fill={heatVar(days[lastIdx] as number)} /> : null}
      {LETTERS.map((l, i) => (
        <text key={i} x={x(i)} y={H - 2} textAnchor="middle" fontSize="8" fill="var(--ink-muted)" fontFamily="var(--font-data)">
          {l}
        </text>
      ))}
    </svg>
  );
}
