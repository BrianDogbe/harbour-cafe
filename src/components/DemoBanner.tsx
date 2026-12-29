// Shown on every page, so nobody mistakes the demo for a real café.
export function DemoBanner() {
  return (
    <div className="bg-harbour-deep text-sm text-white/90">
      <p className="mx-auto max-w-5xl px-5 py-2.5">
        <strong className="text-signal">Demo site.</strong> Harbour Café is a made-up café, built by{" "}
        <a
          href="https://briandogbe.vercel.app"
          className="font-bold text-white underline decoration-signal underline-offset-4"
        >
          Brian Dela Dogbe
        </a>{" "}
        to show how the ordering works. Orders aren&apos;t real and nothing is paid.
      </p>
    </div>
  );
}
