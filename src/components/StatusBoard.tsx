import { getCafeStatus } from "@/lib/menu";

// The café's "harbour board": open, closed or paused, plus the week's hours.
export async function StatusBoard() {
  const status = await getCafeStatus();

  const headline =
    status.state === "open"
      ? `Open now. Orders until ${status.closesAt}.`
      : status.state === "paused"
        ? "Not taking orders right now."
        : "Closed right now.";

  const detail =
    status.state === "open"
      ? "Choose your food below and collect it at the counter."
      : status.state === "paused"
        ? "The kitchen has paused orders for a moment. The menu is still here to look at."
        : "You can still look at the menu. Ordering opens again during the hours below.";

  return (
    <section aria-labelledby="status-title" className="rounded-2xl bg-harbour p-6 text-white sm:p-8">
      <p className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className={`inline-block size-3.5 rounded-full ${
            status.state === "open" ? "bg-signal shadow-[0_0_0_6px_rgba(244,180,26,0.25)]" : "bg-white/40"
          }`}
        />
        <span id="status-title" className="font-display text-2xl font-bold sm:text-3xl">
          {headline}
        </span>
      </p>
      <p className="mt-3 max-w-xl text-white/80">{detail}</p>

      <details className="mt-5">
        <summary className="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-white/30 px-4 font-bold hover:border-white">
          Opening hours
        </summary>
        <dl className="mt-4 grid max-w-sm grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 text-white/85">
          {status.hours.map((row) => (
            <div key={row.day} className="contents">
              <dt>{row.day}</dt>
              <dd className="tabular-nums">{row.text}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-sm text-white/60">Ghana time (GMT).</p>
      </details>
    </section>
  );
}

export function StatusBoardSkeleton() {
  return (
    <div className="rounded-2xl bg-harbour p-6 text-white/70 sm:p-8" aria-busy="true">
      <p className="font-display text-2xl font-bold sm:text-3xl">Checking if we&apos;re open…</p>
    </div>
  );
}
