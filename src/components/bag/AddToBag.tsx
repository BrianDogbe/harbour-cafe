"use client";

import { addToBag, MAX_QUANTITY, quantityOf, setQuantity } from "@/lib/bag";
import { updateBag, useBag } from "@/components/bag/bag-store";

type Props = {
  sizeId: string;
  itemName: string;
  sizeLabel: string;
  pricePesewas: number;
};

// "Add" on a size. Once it's in the bag, it turns into – 2 + so the amount can be changed in place.
export function AddToBag({ sizeId, itemName, sizeLabel, pricePesewas }: Props) {
  const bag = useBag();
  const quantity = quantityOf(bag, sizeId);
  const name = `${itemName}, ${sizeLabel}`;

  if (quantity === 0) {
    return (
      <button
        type="button"
        onClick={() => updateBag((current) => addToBag(current, { sizeId, itemName, sizeLabel, pricePesewas }))}
        aria-label={`Add ${name} to bag`}
        className="mt-2 inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-harbour px-4 font-bold text-white hover:bg-harbour-deep"
      >
        Add
      </button>
    );
  }

  return (
    <div className="mt-2 flex items-center justify-between gap-1 rounded-lg bg-harbour text-white">
      <button
        type="button"
        onClick={() => updateBag((current) => setQuantity(current, sizeId, quantity - 1))}
        aria-label={quantity === 1 ? `Remove ${name} from bag` : `One fewer ${name}`}
        className="inline-flex size-11 items-center justify-center rounded-lg text-xl font-bold hover:bg-harbour-deep"
      >
        <span aria-hidden="true">–</span>
      </button>
      <span className="min-w-6 text-center font-bold tabular-nums" aria-live="polite">
        <span className="sr-only">{name} in bag: </span>
        {quantity}
      </span>
      <button
        type="button"
        onClick={() => updateBag((current) => setQuantity(current, sizeId, quantity + 1))}
        disabled={quantity >= MAX_QUANTITY}
        aria-label={`One more ${name}`}
        className="inline-flex size-11 items-center justify-center rounded-lg text-xl font-bold hover:bg-harbour-deep disabled:opacity-40"
      >
        <span aria-hidden="true">+</span>
      </button>
    </div>
  );
}
