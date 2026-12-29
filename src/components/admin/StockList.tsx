"use client";

import { useId, useState } from "react";
import { StockRow } from "@/components/admin/StockRow";

export type StockItem = {
  id: string;
  itemName: string;
  label: string;
  stock: number;
  isActive: boolean;
};

// The stock list with a search box, so staff can find an item quickly.
export function StockList({ items }: { items: StockItem[] }) {
  const [query, setQuery] = useState("");
  const searchId = useId();
  const words = query.trim().toLowerCase();
  const shown = words ? items.filter((item) => `${item.itemName} ${item.label}`.toLowerCase().includes(words)) : items;

  return (
    <section aria-labelledby={`${searchId}-title`}>
      <h2 id={`${searchId}-title`} className="sr-only">
        Stock by item
      </h2>
      <label htmlFor={searchId} className="font-bold">
        Find an item
      </label>
      <input
        id={searchId}
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="For example: coffee"
        className="mt-1.5 block min-h-11 w-full max-w-sm rounded-lg border border-line bg-white px-3.5"
      />
      <p className="mt-2 text-sm text-muted" aria-live="polite">
        {words ? `${shown.length} of ${items.length} items` : `${items.length} items`}
      </p>

      {shown.length === 0 ? (
        <p className="mt-4 rounded-2xl border border-line bg-white p-6 text-muted">No items match &ldquo;{query}&rdquo;.</p>
      ) : (
        <ul className="mt-4 divide-y divide-line rounded-2xl border border-line bg-white">
          {shown.map((item) => (
            <li key={item.id} className="grid gap-3 p-5 sm:grid-cols-[1fr_auto] sm:items-end">
              <div>
                <h3 className="font-bold">{item.itemName}</h3>
                <p className="text-muted">
                  {item.label}
                  {!item.isActive && ", hidden from the menu"}
                </p>
                {item.stock === 0 && <p className="text-sm font-bold text-buoy">Sold out</p>}
                {item.stock > 0 && item.stock <= 3 && <p className="text-sm font-bold text-sea">Running low</p>}
              </div>
              <StockRow sizeId={item.id} name={`${item.itemName}, ${item.label}`} stock={item.stock} />
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-sm text-muted">
        Items that are never counted (like tea and water) aren&apos;t listed, because they can&apos;t run out.
      </p>
    </section>
  );
}
