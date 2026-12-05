import Link from "next/link";
import type { ReactNode } from "react";
import { ShieldAlert, ShieldCheck, Sun } from "lucide-react";
import { CATEGORY_LABEL } from "@/lib/format";

type Variant = "default" | "r" | "flat" | "ghost" | "safe" | "caution";

interface Props {
  children: ReactNode;
  variant?: Variant | Variant[];
  onPhoto?: boolean;
  className?: string;
  /** Rend un lien (page de catégorie). Jamais à l'intérieur d'un autre lien (carte, ligne). */
  href?: string;
}

/** Sticker incliné (catégorie, sécurité de marque, heatwave). Trois au plus par carte. */
export function Sticker({ children, variant = "default", onPhoto = false, className = "", href }: Props) {
  const variants = (Array.isArray(variant) ? variant : [variant]).filter((v) => v !== "default");
  const cls = ["tr-sticker", ...variants, onPhoto ? "on-photo" : "", href ? "link" : "", className].filter(Boolean).join(" ");
  return href ? (
    <Link href={href} className={cls}>
      {children}
    </Link>
  ) : (
    <span className={cls}>{children}</span>
  );
}

export function CategorySticker({
  category,
  onPhoto,
  tilt = "left",
  className,
  href,
}: {
  category: string;
  onPhoto?: boolean;
  tilt?: "left" | "right" | "flat";
  className?: string;
  href?: string;
}) {
  return (
    <Sticker variant={tilt === "right" ? "r" : tilt === "flat" ? "flat" : "default"} onPhoto={onPhoto} className={className} href={href}>
      {CATEGORY_LABEL[category] ?? category}
    </Sticker>
  );
}

export function SafetySticker({ brandSafe, tilt = "right", className }: { brandSafe: boolean; tilt?: "left" | "right" | "flat"; className?: string }) {
  const t: Variant = tilt === "right" ? "r" : tilt === "flat" ? "flat" : "default";
  return brandSafe ? (
    <Sticker variant={["safe", t]} className={className}>
      <ShieldCheck strokeWidth={1.75} aria-hidden="true" />
      Brand-safe
    </Sticker>
  ) : (
    <Sticker variant={["caution", t]} className={className}>
      <ShieldAlert strokeWidth={1.75} aria-hidden="true" />
      Caution
    </Sticker>
  );
}

export function HeatwaveSticker({ days, onPhoto }: { days: number; onPhoto?: boolean }) {
  if (days < 2) return null;
  return (
    <Sticker variant={["ghost", "flat"]} onPhoto={onPhoto}>
      <Sun strokeWidth={1.75} aria-hidden="true" />
      Heatwave · day {days}
    </Sticker>
  );
}
