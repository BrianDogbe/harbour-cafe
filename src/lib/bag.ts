import { z } from "zod";

// The bag's rules, kept as plain functions so they're easy to test.
// Prices and names are kept only to show the bag; checkout ignores them and uses the database's prices.

export const MAX_QUANTITY = 20; // per size, the same limit as the database
export const MAX_LINES = 20; // different sizes in one order, the same limit as the database

export type BagLine = {
  sizeId: string;
  itemName: string;
  sizeLabel: string;
  pricePesewas: number;
  quantity: number;
};

export type Bag = readonly BagLine[];

export const EMPTY_BAG: Bag = Object.freeze([]);

const lineSchema = z.object({
  sizeId: z.uuid(),
  itemName: z.string().min(1).max(60),
  sizeLabel: z.string().min(1).max(30),
  pricePesewas: z.number().int().positive().max(1_000_000),
  quantity: z.number().int().min(1).max(MAX_QUANTITY),
});

// Reads a bag saved earlier. Anything damaged or edited by hand is dropped, not trusted.
export function parseBag(raw: unknown): Bag {
  if (!Array.isArray(raw)) return EMPTY_BAG;
  const lines: BagLine[] = [];
  for (const entry of raw) {
    const result = lineSchema.safeParse(entry);
    if (result.success && !lines.some((line) => line.sizeId === result.data.sizeId)) {
      lines.push(result.data);
    }
    if (lines.length === MAX_LINES) break;
  }
  return lines;
}

const clampQuantity = (quantity: number) => Math.min(Math.max(Math.trunc(quantity), 0), MAX_QUANTITY);

// Adds one of a size, or more if a quantity is given. A full bag or a full line stays as it is.
export function addToBag(bag: Bag, item: Omit<BagLine, "quantity">, quantity = 1): Bag {
  if (!Number.isFinite(quantity) || quantity < 1) return bag;
  const existing = bag.find((line) => line.sizeId === item.sizeId);
  if (existing) {
    return setQuantity(bag, item.sizeId, existing.quantity + quantity);
  }
  if (bag.length >= MAX_LINES) return bag;
  return [...bag, { ...item, quantity: clampQuantity(quantity) }];
}

// Sets a size's quantity. Zero or less removes it.
export function setQuantity(bag: Bag, sizeId: string, quantity: number): Bag {
  if (!Number.isFinite(quantity)) return bag;
  const next = clampQuantity(quantity);
  if (next === 0) return removeFromBag(bag, sizeId);
  return bag.map((line) => (line.sizeId === sizeId ? { ...line, quantity: next } : line));
}

export function removeFromBag(bag: Bag, sizeId: string): Bag {
  return bag.filter((line) => line.sizeId !== sizeId);
}

export function quantityOf(bag: Bag, sizeId: string): number {
  return bag.find((line) => line.sizeId === sizeId)?.quantity ?? 0;
}

export function bagCount(bag: Bag): number {
  return bag.reduce((sum, line) => sum + line.quantity, 0);
}

// For display only. The real total is worked out by the database at checkout.
export function bagTotal(bag: Bag): number {
  return bag.reduce((sum, line) => sum + line.pricePesewas * line.quantity, 0);
}

// What the checkout sends: only which sizes and how many. No prices, no names.
export function toOrderItems(bag: Bag): { size_id: string; quantity: number }[] {
  return bag.map((line) => ({ size_id: line.sizeId, quantity: line.quantity }));
}
