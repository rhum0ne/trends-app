import { Suspense } from "react";
import { Logo } from "@/components/Logo";
import { PoweredBy } from "@/components/PoweredBy";
import { MainNav, MainNavLive } from "./MainNav";

/** En-tête : logo, navigation, « Powered by upTake ». 68 px, fine bordure basse ; la nav passe dessous sur mobile. */
export function Header() {
  return (
    <header className="tr-header">
      <div className="tr-wrap flex min-h-[68px] flex-wrap items-center gap-x-8 gap-y-2 py-3 md:py-0">
        <Logo size={34} />
        <nav aria-label="Main" className="order-last w-full md:order-none md:w-auto md:flex-1">
          <Suspense fallback={<MainNav />}>
            <MainNavLive />
          </Suspense>
        </nav>
        <PoweredBy className="ml-auto md:ml-0" />
      </div>
    </header>
  );
}
