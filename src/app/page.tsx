import { Suspense } from "react";
import { BagBar } from "@/components/bag/BagBar";
import { DemoBanner } from "@/components/DemoBanner";
import { MenuList, MenuSkeleton } from "@/components/MenuList";
import { StatusBoard, StatusBoardSkeleton } from "@/components/StatusBoard";

// The page frame loads instantly; the status board and menu stream in with live data.
export default function HomePage() {
  return (
    <>
      <DemoBanner />
      <header className="mx-auto w-full max-w-5xl px-5 pt-10 pb-6">
        <h1 className="text-5xl font-extrabold tracking-tight text-harbour sm:text-6xl">Harbour Café</h1>
        <p className="mt-3 max-w-xl text-lg text-muted">
          Coffee, breakfast and Ghanaian favourites by the water. Order on your phone and collect at the counter.
        </p>
      </header>

      {/* Extra space at the bottom so the bag bar never covers the last dish. */}
      <main className="mx-auto w-full max-w-5xl flex-1 space-y-12 px-5 pb-28">
        <Suspense fallback={<StatusBoardSkeleton />}>
          <StatusBoard />
        </Suspense>

        <Suspense fallback={<MenuSkeleton />}>
          <MenuList />
        </Suspense>
      </main>

      <footer className="border-t border-line pb-20">
        <p className="mx-auto max-w-5xl px-5 py-6 text-sm text-muted">
          Harbour Café is a demo by Brian Dela Dogbe. The café, menu and orders are made up.
        </p>
      </footer>

      <BagBar />
    </>
  );
}
