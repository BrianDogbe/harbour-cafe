"use client"; // Error boundaries must be Client Components

import { useEffect } from "react";

// Shown if the menu or the café status can't be loaded, for example when the database is unreachable.
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-16">
      <h1 className="text-3xl font-extrabold text-harbour">The menu didn&apos;t load</h1>
      <p className="mt-3 max-w-xl text-muted">
        We couldn&apos;t reach the café&apos;s system just now. Check your connection and try again.
      </p>
      <button
        type="button"
        onClick={() => retry()}
        className="mt-6 inline-flex min-h-11 items-center rounded-full bg-harbour px-6 font-bold text-white hover:bg-harbour-deep"
      >
        Try again
      </button>
    </main>
  );
}
