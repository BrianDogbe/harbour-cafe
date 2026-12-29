"use client";

import Link from "next/link";
import { bagCount } from "@/lib/bag";
import { useBag } from "@/components/bag/bag-store";

// "Bag" in the header, with the number of items once there are any.
export function BagLink() {
  const count = bagCount(useBag());
  return (
    <Link
      href="/bag"
      className="inline-flex min-h-11 items-center gap-2 rounded-full bg-harbour px-4 font-bold text-white hover:bg-harbour-deep"
    >
      <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 8h12l-1 12H7L6 8Z" />
        <path d="M9 8V6a3 3 0 0 1 6 0v2" />
      </svg>
      <span>Bag</span>
      {count > 0 && (
        <span className="grid min-w-6 place-items-center rounded-full bg-signal px-1.5 text-sm text-harbour-deep tabular-nums">
          <span className="sr-only">, </span>
          {count}
          <span className="sr-only"> {count === 1 ? "item" : "items"}</span>
        </span>
      )}
    </Link>
  );
}
