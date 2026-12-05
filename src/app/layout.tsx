import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Archivo, Martian_Mono } from "next/font/google";
import { ThermalFilterDefs } from "@/components/ThermalImage";
import { THEME_SCRIPT } from "@/components/ThemeToggle";
import { Analytics } from "@/components/Analytics";
import { UpTake } from "@/components/UpTake";
import { SITE_URL } from "@/lib/links";
import "./globals.css";

// Archivo pour les titres et le texte (axes largeur 62–125 et graisse) ; Martian Mono pour les chiffres
// et le code (CLAUDE.md § 10)
const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  axes: ["wdth"],
  display: "swap",
});
const martian = Martian_Mono({
  variable: "--font-martian",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "trends° · the internet's weather report", template: "%s" },
  description: "The trend of the day, and how to use it for your product. Heat, forecast and post angles for makers. Powered by upTake.",
  applicationName: "trends°",
  alternates: { types: { "application/rss+xml": [{ url: "/feed.xml", title: "trends° · the internet's weather report" }] } },
};

export const viewport: Viewport = {
  // Barre du navigateur : couleur de fond du thème du système (night / day)
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0b0a12" },
    { media: "(prefers-color-scheme: light)", color: "#f7f5fb" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-theme="night" className={`${archivo.variable} ${martian.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="flex min-h-dvh flex-col">
        <ThermalFilterDefs />
        {children}
        <Analytics />
        {/* usePathname() n'est connu qu'à l'exécution : sous Suspense pour ne pas bloquer le prérendu */}
        <Suspense fallback={null}>
          <UpTake />
        </Suspense>
      </body>
    </html>
  );
}
