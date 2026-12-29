"use client";

import Image from "next/image";
import { useEffect, useId, useState } from "react";
import { addToBag, MAX_QUANTITY, quantityOf } from "@/lib/bag";
import type { MenuItem } from "@/lib/menu";
import { formatPesewas } from "@/lib/money";
import { updateBag, useBag } from "@/components/bag/bag-store";

// One dish: photo, description, a choice of size, and one "Add" button that shows the price.
export function DishCard({ item, priority = false }: { item: MenuItem; priority?: boolean }) {
  const firstAvailable = item.sizes.find((size) => !size.soldOut) ?? item.sizes[0];
  const [sizeId, setSizeId] = useState(firstAvailable.id);
  const [justAdded, setJustAdded] = useState(false);
  const bag = useBag();
  const groupId = useId();

  const size = item.sizes.find((s) => s.id === sizeId) ?? firstAvailable;
  const allSoldOut = item.sizes.every((s) => s.soldOut);
  const inBag = quantityOf(bag, size.id);
  const atLimit = inBag >= MAX_QUANTITY || (size.fewLeft !== null && inBag >= size.fewLeft);

  useEffect(() => {
    if (!justAdded) return;
    const timer = setTimeout(() => setJustAdded(false), 1600);
    return () => clearTimeout(timer);
  }, [justAdded]);

  function add() {
    updateBag((current) =>
      addToBag(current, { sizeId: size.id, itemName: item.name, sizeLabel: size.label, pricePesewas: size.pricePesewas }),
    );
    setJustAdded(true);
  }

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-line bg-white" aria-labelledby={`${groupId}-name`}>
      <div className="relative aspect-[4/3] bg-mist">
        {item.image ? (
          <Image
            src={item.image.url}
            alt={item.image.alt}
            fill
            sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw"
            className={`object-cover ${allSoldOut ? "grayscale" : ""}`}
            priority={priority}
          />
        ) : null}
        {allSoldOut && (
          <span className="absolute top-3 left-3 rounded-full bg-buoy px-3 py-1 text-sm font-bold text-white">Sold out today</span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 id={`${groupId}-name`} className="text-xl font-bold">
          {item.name}
        </h3>
        {item.description && <p className="mt-1 text-muted">{item.description}</p>}

        {item.sizes.length > 1 ? (
          <fieldset className="mt-4">
            <legend className="sr-only">Size of {item.name}</legend>
            <div className="flex flex-wrap gap-2">
              {item.sizes.map((option) => (
                <label
                  key={option.id}
                  className={`inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border px-4 font-bold has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-signal ${
                    option.id === size.id ? "border-harbour bg-harbour text-white" : "border-line text-harbour hover:border-harbour"
                  } ${option.soldOut ? "cursor-not-allowed line-through opacity-50" : ""}`}
                >
                  <input
                    type="radio"
                    name={`${groupId}-size`}
                    value={option.id}
                    checked={option.id === size.id}
                    disabled={option.soldOut}
                    onChange={() => setSizeId(option.id)}
                    className="sr-only"
                  />
                  {option.label}
                  <span className="font-normal opacity-80">{formatPesewas(option.pricePesewas)}</span>
                </label>
              ))}
            </div>
          </fieldset>
        ) : (
          <p className="mt-4 text-muted">{size.label}</p>
        )}

        <div className="mt-auto pt-5">
          {size.fewLeft !== null && !size.soldOut && (
            <p className="mb-2 text-sm font-bold text-sea">Only {size.fewLeft} left</p>
          )}
          <button
            type="button"
            onClick={add}
            disabled={allSoldOut || size.soldOut || atLimit}
            className="inline-flex min-h-12 w-full items-center justify-between gap-3 rounded-full bg-harbour px-5 font-bold text-white hover:bg-harbour-deep disabled:cursor-not-allowed disabled:bg-line disabled:text-muted"
          >
            <span aria-live="polite">
              {allSoldOut || size.soldOut ? "Sold out" : justAdded ? "Added to bag" : atLimit ? "No more available" : "Add to bag"}
            </span>
            {!(allSoldOut || size.soldOut) && <span className="tabular-nums">{formatPesewas(size.pricePesewas)}</span>}
          </button>
          {inBag > 0 && (
            <p className="mt-2 text-center text-sm text-muted">
              {inBag} in your bag ({size.label})
            </p>
          )}
        </div>
      </div>
    </article>
  );
}
