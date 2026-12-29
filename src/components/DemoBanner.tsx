// Shown on every customer page, so nobody mistakes the demo for a real café.
export function DemoBanner() {
  return (
    <div className="bg-harbour-deep text-sm text-white/90">
      <p className="mx-auto max-w-6xl px-5 py-2">
        <strong className="text-signal">Demo site.</strong> A made-up café built by{" "}
        <a href="https://briandogbe.vercel.app" className="font-bold text-white underline decoration-signal underline-offset-4">
          Brian Dela Dogbe
        </a>
        . Orders aren&apos;t real and nothing is paid.
      </p>
    </div>
  );
}
