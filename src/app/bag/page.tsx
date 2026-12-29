import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BagView } from "@/components/bag/BagView";
import { DemoBanner } from "@/components/DemoBanner";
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
        live[size.id] = { pricePesewas: size.pricePesewas, soldOut: size.soldOut, fewLeft: size.fewLeft };
      }
    }
  }

  return <BagView live={live} cafeState={status.state} closesAt={status.closesAt} />;
}

export default function BagPage() {
  return (
    <>
      <DemoBanner />
      <header className="mx-auto w-full max-w-3xl px-5 pt-8 pb-6">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center gap-2 font-bold text-harbour underline-offset-4 hover:underline"
        >
          <span aria-hidden="true">←</span> Back to the menu
        </Link>
        <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-harbour sm:text-5xl">Your bag</h1>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-5 pb-16">
        <Suspense
          fallback={
            <p className="text-muted" aria-busy="true">
              Checking today&apos;s menu…
            </p>
          }
        >
          <LiveBag />
        </Suspense>
      </main>
    </>
  );
}
