import { clampHeat, heatLevelIndex } from "@/lib/heat/levels";

interface Props {
  heat: number;
  size?: "md" | "xl";
  cooled?: boolean;
  className?: string;
}

/** Le degré, coloré par niveau (classe tr-heat l0…l4). */
export function HeatBadge({ heat, size = "md", cooled = false, className = "" }: Props) {
  const h = clampHeat(heat);
  const cls = ["tr-heat", cooled ? "cooled" : `l${heatLevelIndex(h)}`, size === "xl" ? "xl" : "", className]
    .filter(Boolean)
    .join(" ");
  return (
    <span className={cls} aria-label={`${h} degrees`}>
      {h}
      <span aria-hidden="true">°</span>
    </span>
  );
}
