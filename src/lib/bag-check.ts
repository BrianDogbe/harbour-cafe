import type { Bag, BagLine } from "@/lib/bag";

// Compares the bag saved on the phone with the live menu, so nobody orders at an old price
// or orders something that has just sold out.

export type LiveSize = {
  pricePesewas: number;
  soldOut: boolean;
  fewLeft: number | null; // set when 3 or fewer are left
  imageUrl?: string | null; // the dish photo, for the bag's thumbnails
};

export type LineStatus =
  | { kind: "ok" }
  | { kind: "price_changed"; oldPricePesewas: number }
  | { kind: "too_many"; left: number }
  | { kind: "sold_out" }
  | { kind: "unavailable" };

export type CheckedLine = BagLine & {
  status: LineStatus;
  livePricePesewas: number | null;
};

export type CheckedBag = {
  lines: CheckedLine[];
  totalPesewas: number; // at today's prices, counting only lines that can be ordered
  problems: number; // lines that must be fixed before ordering
  canOrder: boolean;
};

export function checkBag(bag: Bag, live: Record<string, LiveSize>): CheckedBag {
  const lines = bag.map((line): CheckedLine => {
    const size = live[line.sizeId];
    if (!size) return { ...line, status: { kind: "unavailable" }, livePricePesewas: null };
    if (size.soldOut) return { ...line, status: { kind: "sold_out" }, livePricePesewas: size.pricePesewas };
    if (size.fewLeft !== null && line.quantity > size.fewLeft) {
      return { ...line, status: { kind: "too_many", left: size.fewLeft }, livePricePesewas: size.pricePesewas };
    }
    if (size.pricePesewas !== line.pricePesewas) {
      return {
        ...line,
        status: { kind: "price_changed", oldPricePesewas: line.pricePesewas },
        livePricePesewas: size.pricePesewas,
      };
    }
    return { ...line, status: { kind: "ok" }, livePricePesewas: size.pricePesewas };
  });

  const orderable = (line: CheckedLine) => line.status.kind === "ok" || line.status.kind === "price_changed";

  const totalPesewas = lines
    .filter(orderable)
    .reduce((sum, line) => sum + (line.livePricePesewas ?? 0) * line.quantity, 0);
  const problems = lines.filter((line) => !orderable(line)).length;

  return { lines, totalPesewas, problems, canOrder: lines.length > 0 && problems === 0 };
}
