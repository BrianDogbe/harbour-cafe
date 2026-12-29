"use client";

import Image from "next/image";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { MAX_QUANTITY, removeFromBag, setQuantity, toOrderItems } from "@/lib/bag";
import { checkBag, type CheckedLine, type LiveSize } from "@/lib/bag-check";
import { formatPesewas } from "@/lib/money";
import { updateBag, useBag } from "@/components/bag/bag-store";
import { CheckoutForm } from "@/components/bag/CheckoutForm";

type Props = {
  live: Record<string, LiveSize>;
  cafeState: "open" | "closed" | "paused";
  closesAt: string | null;
};

// True only in the browser, after the saved bag has been read. Avoids a flash of "Your bag is empty".
const subscribeNever = () => () => {};
const useHasMounted = () =>
  useSyncExternalStore(
    subscribeNever,
    () => true,
    () => false,
  );

export function BagView({ live, cafeState, closesAt }: Props) {
  const bag = useBag();
  const mounted = useHasMounted();

  if (!mounted) {
    return (
      <p className="text-muted" aria-busy="true">
        Loading your bag…
      </p>
    );
  }

  const checked = checkBag(bag, live);

  if (checked.lines.length === 0) {
    return (
      <div className="rounded-2xl border border-line bg-white p-8">
        <h2 className="text-2xl font-extrabold text-harbour">Your bag is empty</h2>
        <p className="mt-2 text-muted">Add something from the menu and it will show up here.</p>
        <Link
          href="/#menu"
          className="mt-5 inline-flex min-h-11 items-center rounded-full bg-harbour px-6 font-bold text-white hover:bg-harbour-deep"
        >
          See the menu
        </Link>
      </div>
    );
  }

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[1fr_400px]">
      <div className="space-y-6">
        {cafeState !== "open" && (
          <p role="status" className="rounded-xl border-l-4 border-signal bg-white p-4">
            {cafeState === "paused"
              ? "The kitchen has paused orders for a moment. Your bag is saved, so you can order once it reopens."
              : "The café is closed right now. Your bag is saved, so you can order once it opens."}
          </p>
        )}

        <section aria-labelledby="lines-title">
          <h2 id="lines-title" className="sr-only">
            Items in your bag
          </h2>
          <ul className="divide-y divide-line rounded-2xl border border-line bg-white">
            {checked.lines.map((line) => (
              <BagRow key={line.sizeId} line={line} imageUrl={live[line.sizeId]?.imageUrl ?? null} />
            ))}
          </ul>
        </section>
        <Link href="/#menu" className="inline-flex min-h-11 items-center font-bold text-harbour underline underline-offset-4">
          Add something else
        </Link>
      </div>

      {/* Stays in view on wide screens while the item list scrolls. */}
      <aside className="space-y-4 lg:sticky lg:top-24">
        <section aria-labelledby="total-title" className="rounded-2xl bg-harbour p-6 text-white">
          <h2 id="total-title" className="flex items-baseline justify-between gap-4 text-xl font-bold">
            <span>Total</span>
            <span className="tabular-nums">{formatPesewas(checked.totalPesewas)}</span>
          </h2>
          <p className="mt-2 text-sm text-white/80">
            {checked.problems > 0
              ? `Fix the ${checked.problems === 1 ? "item" : `${checked.problems} items`} marked in your bag to order. Items that can't be ordered aren't counted.`
              : "Pay when you collect. The café's system checks every price again when you order."}
          </p>
          {cafeState === "open" && closesAt && checked.canOrder && (
            <p className="mt-1 text-sm text-white/80">Orders are taken until {closesAt}.</p>
          )}
        </section>

        <CheckoutForm
          itemsJson={JSON.stringify(toOrderItems(bag))}
          canOrder={checked.canOrder && cafeState === "open"}
        />
      </aside>
    </div>
  );
}

function BagRow({ line, imageUrl }: { line: CheckedLine; imageUrl: string | null }) {
  const name = `${line.itemName}, ${line.sizeLabel}`;
  const blocked = line.status.kind === "sold_out" || line.status.kind === "unavailable";
  const price = line.livePricePesewas ?? line.pricePesewas;

  return (
    <li className="grid grid-cols-[64px_1fr] gap-x-4 gap-y-3 p-5 sm:grid-cols-[72px_1fr_auto] sm:items-center">
      <div className="relative size-16 overflow-hidden rounded-xl bg-mist sm:size-[72px]">
        {imageUrl && <Image src={imageUrl} alt="" fill sizes="72px" className={`object-cover ${blocked ? "grayscale" : ""}`} />}
      </div>
      <div>
        <h3 className={`text-lg font-bold ${blocked ? "text-muted line-through" : ""}`}>{line.itemName}</h3>
        <p className="text-muted">
          {line.sizeLabel}, {formatPesewas(price)} each
        </p>
        <LineMessage line={line} />
      </div>

      <div className="col-span-2 flex items-center gap-3 sm:col-span-1 sm:justify-end">
        {blocked ? (
          <button
            type="button"
            onClick={() => updateBag((bag) => removeFromBag(bag, line.sizeId))}
            className="inline-flex min-h-11 items-center rounded-full border border-buoy px-4 font-bold text-buoy hover:bg-buoy hover:text-white"
          >
            Remove <span className="sr-only">{name}</span>
          </button>
        ) : (
          <>
            <div className="flex items-center rounded-lg border border-line">
              <button
                type="button"
                onClick={() => updateBag((bag) => setQuantity(bag, line.sizeId, line.quantity - 1))}
                aria-label={line.quantity === 1 ? `Remove ${name} from bag` : `One fewer ${name}`}
                className="inline-flex size-11 items-center justify-center text-xl font-bold text-harbour hover:bg-mist"
              >
                <span aria-hidden="true">–</span>
              </button>
              <span className="min-w-8 text-center font-bold tabular-nums" aria-live="polite">
                <span className="sr-only">{name}, quantity </span>
                {line.quantity}
              </span>
              <button
                type="button"
                onClick={() => updateBag((bag) => setQuantity(bag, line.sizeId, line.quantity + 1))}
                disabled={line.quantity >= MAX_QUANTITY || line.status.kind === "too_many"}
                aria-label={`One more ${name}`}
                className="inline-flex size-11 items-center justify-center text-xl font-bold text-harbour hover:bg-mist disabled:opacity-30"
              >
                <span aria-hidden="true">+</span>
              </button>
            </div>
            <p className="min-w-24 text-right font-bold tabular-nums">{formatPesewas(price * line.quantity)}</p>
          </>
        )}
      </div>
    </li>
  );
}

function LineMessage({ line }: { line: CheckedLine }) {
  const { status } = line;
  switch (status.kind) {
    case "price_changed":
      return (
        <p className="mt-1 text-sm font-bold text-sea">
          The price changed from {formatPesewas(status.oldPricePesewas)}. Your total uses today&apos;s price.
        </p>
      );
    case "too_many":
      return (
        <p className="mt-1 text-sm font-bold text-buoy">
          Only {status.left} left.{" "}
          <button
            type="button"
            onClick={() => updateBag((bag) => setQuantity(bag, line.sizeId, status.left))}
            className="inline-flex min-h-11 items-center underline underline-offset-4"
          >
            Change to {status.left}
          </button>
        </p>
      );
    case "sold_out":
      return <p className="mt-1 text-sm font-bold text-buoy">Sold out since you added it.</p>;
    case "unavailable":
      return <p className="mt-1 text-sm font-bold text-buoy">No longer on the menu.</p>;
    default:
      return null;
  }
}
