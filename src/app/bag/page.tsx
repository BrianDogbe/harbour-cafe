import type { Metadata } from "next";
import { Suspense } from "react";
import { BagView } from "@/components/bag/BagView";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import type { LiveSize } from "@/lib/bag-check";
import { getCafeStatus, getMenu } from "@/lib/menu";

export const metadata: Metadata = {
  title: "Your bag",
};

// Reads today's menu and opening status, then hands them to the bag so it can be checked.
async function LiveBag() {
  const [menu, status] = await Promise.all([getMenu(), getCafeStatus()]);

  const live: Record<string, LiveSize> = {};
  for (const category of menu) {
    for (const item of category.items) {
      for (const size of item.sizes) {
        live[size.id] = {
          pricePesewas: size.pricePesewas,
          soldOut: size.soldOut,
          fewLeft: size.fewLeft,
          imageUrl: item.image?.url ?? null,
        };
      }
    }
  }

  return <BagView live={live} cafeState={status.state} closesAt={status.closesAt} />;
}

function BagSkeleton() {
  return (
    <div aria-busy="true" aria-label="Checking today's menu" className="grid items-start gap-8 lg:grid-cols-[1fr_400px]">
      <div className="h-64 animate-pulse rounded-2xl border border-line bg-white" />
      <div className="h-72 animate-pulse rounded-2xl bg-harbour/80" />
    </div>
  );
}

export default function BagPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pt-8 pb-16 sm:pt-10">
        <h1 className="text-4xl font-extrabold tracking-tight text-harbour sm:text-5xl">Your bag</h1>
        <div className="mt-6">
          <Suspense fallback={<BagSkeleton />}>
            <LiveBag />
          </Suspense>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
