"use client";

import { useEffect } from "react";
import { EMPTY_BAG } from "@/lib/bag";
import { updateBag } from "@/components/bag/bag-store";

// Empties the bag once the order is confirmed, then drops "?new=1" from the address,
// so opening this receipt again later never clears a new bag.
export function ClearBag() {
  useEffect(() => {
    updateBag(() => EMPTY_BAG);
    const url = new URL(window.location.href);
    url.searchParams.delete("new");
    window.history.replaceState(window.history.state, "", url.pathname + url.search);
  }, []);
  return null;
}
