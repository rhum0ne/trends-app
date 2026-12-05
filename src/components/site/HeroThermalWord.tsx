"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { CategorySticker, SafetySticker } from "@/components/Sticker";
import { clampHeat } from "@/lib/heat/levels";
import { categoryPath } from "@/lib/trends/paths";

const COUNT_MS = 400;

/** Le degré compte de 0 à sa valeur en 400 ms (ease-out cubique) ; valeur directe si le mouvement est réduit. */
function useCountUp(target: number): number {
  const [value, setValue] = useState(target);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const t0 = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / COUNT_MS);
      setValue(Math.round(target * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  return value;
}

interface Props {
  title: string;
  heat: number;
  category: string;
  brandSafe: boolean;
}

/**
 * Le titre de la tendance du jour, rempli d'un dégradé thermique qui ondule, avec un halo qui respire derrière,
 * le degré en exposant et les stickers posés sur les coins. Couleurs : classe lv0…lv4 du héros (globals.css).
 */
export function HeroThermalWord({ title, heat, category, brandSafe }: Props) {
  const h = clampHeat(heat);
  const shown = useCountUp(h);
  // Longueur du mot le plus long : un titre long réduit la taille du mot pour ne jamais déborder
  const chars = Math.max(3, ...title.split(/\s+/).map((w) => w.length));
  return (
    <div className="tr-word-wrap">
      <div className="tr-word-halo" aria-hidden="true" />
      <h1 id="hero-title" className="tr-word" style={{ "--chars": chars } as CSSProperties}>
        {title}
      </h1>
      <span className="tr-word-deg" role="img" aria-label={`${h} degrees`}>
        <span aria-hidden="true">{shown}°</span>
      </span>
      <CategorySticker category={category} tilt="flat" className="tr-word-tl" href={categoryPath(category)} />
      <SafetySticker brandSafe={brandSafe} tilt="flat" className="tr-word-br" />
    </div>
  );
}
