import type { OrderStatus } from "@/lib/order-status";

const STEPS: { status: OrderStatus; label: string }[] = [
  { status: "received", label: "Received" },
  { status: "preparing", label: "Preparing" },
  { status: "ready", label: "Ready" },
  { status: "collected", label: "Collected" },
];

// Shows where an order has got to: four steps, with the current one highlighted.
export function OrderTracker({ status }: { status: OrderStatus }) {
  if (status === "cancelled") {
    return <p className="rounded-xl bg-white/10 px-4 py-3 font-bold">This order was cancelled. Nothing is owed.</p>;
  }

  const current = STEPS.findIndex((step) => step.status === status);

  return (
    <ol className="grid grid-cols-4 gap-2" aria-label="Order progress">
      {STEPS.map((step, index) => {
        const done = index < current;
        const active = index === current;
        return (
          <li key={step.status} aria-current={active ? "step" : undefined} className="text-center">
            <span
              className={`block h-2 rounded-full ${done || active ? "bg-signal" : "bg-white/20"} ${active ? "motion-safe:animate-pulse" : ""}`}
            />
            <span className={`mt-2 block text-sm ${active ? "font-bold text-white" : done ? "text-white/80" : "text-white/50"}`}>
              {step.label}
              {done && <span className="sr-only"> (done)</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
