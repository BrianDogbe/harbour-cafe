"use client";

import Link from "next/link";
import { bagCount, bagTotal } from "@/lib/bag";
import { formatPesewas } from "@/lib/money";
import { useBag } from "@/components/bag/bag-store";

// A bar along the bottom of the screen once something is in the bag.
export function BagBar() {
  const bag = useBag();
  const count = bagCount(bag);
  if (count === 0) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-10 border-t border-harbour-deep bg-harbour px-5 py-3 text-white shadow-[0_-8px_24px_rgba(10,44,56,0.25)]">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
        <p>
          <span className="font-bold">
            {count} {count === 1 ? "item" : "items"}
          </span>
          <span className="text-white/80">, {formatPesewas(bagTotal(bag))}</span>
        </p>
        <Link
          href="/bag"
          className="inline-flex min-h-11 items-center rounded-full bg-signal px-5 font-bold text-harbour-deep hover:bg-white"
        >
          View bag
        </Link>
      </div>
    </div>
  );
}
