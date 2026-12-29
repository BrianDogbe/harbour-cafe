"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

// Reloads the page's data every few seconds while it's open, so it stays up to date
// without the visitor pressing reload. It pauses while the tab is hidden.
export function AutoRefresh({ seconds }: { seconds: number }) {
  const router = useRouter();

  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, seconds * 1000);
    return () => clearInterval(timer);
  }, [router, seconds]);

  return null;
}
