import { Suspense } from "react";
import { BagBar } from "@/components/bag/BagBar";
import { HomeHero, HomeHeroSkeleton } from "@/components/HomeHero";
import { MenuList, MenuSkeleton } from "@/components/MenuList";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";

// The page frame loads instantly; the opening status and menu stream in with live data.
export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pt-8 pb-16 sm:pt-12">
        <Suspense fallback={<HomeHeroSkeleton />}>
          <HomeHero />
        </Suspense>

        <div id="menu" className="mt-14 scroll-mt-20">
          <Suspense fallback={<MenuSkeleton />}>
            <MenuList />
          </Suspense>
        </div>
      </main>
      <SiteFooter />
      <BagBar />
    </>
  );
}
