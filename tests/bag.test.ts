import { describe, expect, it } from "vitest";
import {
  addToBag,
  bagCount,
  bagTotal,
  EMPTY_BAG,
  MAX_LINES,
  MAX_QUANTITY,
  parseBag,
  quantityOf,
  removeFromBag,
  setQuantity,
  toOrderItems,
  type Bag,
} from "@/lib/bag";

// Real-looking ids (random version-4 UUIDs, like the database makes).
const COFFEE = "3f6c2a9e-8b1d-4c3e-9a7f-1d2e3f4a5b6c";
const JOLLOF = "7a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d";
const id = (n: number) => `00000000-0000-4000-8000-${n.toString().padStart(12, "0")}`;

const coffee = { sizeId: COFFEE, itemName: "Iced coffee", sizeLabel: "Regular", pricePesewas: 3500 };
const jollof = { sizeId: JOLLOF, itemName: "Jollof rice and chicken", sizeLabel: "Large", pricePesewas: 8500 };

describe("adding to the bag", () => {
  it("adds a new size with a quantity of 1", () => {
    const bag = addToBag(EMPTY_BAG, coffee);
    expect(bag).toEqual([{ ...coffee, quantity: 1 }]);
  });

  it("adds to the same line when the size is already in the bag", () => {
    const bag = addToBag(addToBag(EMPTY_BAG, coffee), coffee, 2);
    expect(bag).toHaveLength(1);
    expect(quantityOf(bag, COFFEE)).toBe(3);
  });

  it("never goes above the most allowed per size", () => {
    const bag = addToBag(addToBag(EMPTY_BAG, coffee, 15), coffee, 15);
    expect(quantityOf(bag, COFFEE)).toBe(MAX_QUANTITY);
  });

  it("ignores zero, negative and nonsense quantities", () => {
    expect(addToBag(EMPTY_BAG, coffee, 0)).toBe(EMPTY_BAG);
    expect(addToBag(EMPTY_BAG, coffee, -2)).toBe(EMPTY_BAG);
    expect(addToBag(EMPTY_BAG, coffee, Number.NaN)).toBe(EMPTY_BAG);
  });

  it("doesn't add a new size once the bag holds the most different sizes", () => {
    let bag: Bag = EMPTY_BAG;
    for (let n = 1; n <= MAX_LINES; n++) bag = addToBag(bag, { ...coffee, sizeId: id(n) });
    const full = addToBag(bag, jollof);
    expect(full).toHaveLength(MAX_LINES);
    expect(quantityOf(full, JOLLOF)).toBe(0);
  });
});

describe("changing quantities", () => {
  it("sets a new quantity", () => {
    const bag = setQuantity(addToBag(EMPTY_BAG, coffee), COFFEE, 4);
    expect(quantityOf(bag, COFFEE)).toBe(4);
  });

  it("removes the size when the quantity reaches zero", () => {
    const bag = setQuantity(addToBag(EMPTY_BAG, coffee), COFFEE, 0);
    expect(bag).toHaveLength(0);
  });

  it("removes one size and keeps the others", () => {
    const bag = removeFromBag(addToBag(addToBag(EMPTY_BAG, coffee), jollof), COFFEE);
    expect(bag).toEqual([{ ...jollof, quantity: 1 }]);
  });
});

describe("totals", () => {
  it("counts items and adds up the total in pesewas", () => {
    const bag = addToBag(addToBag(EMPTY_BAG, coffee, 2), jollof);
    expect(bagCount(bag)).toBe(3);
    expect(bagTotal(bag)).toBe(2 * 3500 + 8500);
  });

  it("is zero for an empty bag", () => {
    expect(bagCount(EMPTY_BAG)).toBe(0);
    expect(bagTotal(EMPTY_BAG)).toBe(0);
  });
});

describe("what checkout sends", () => {
  it("sends only size ids and quantities, never prices or names", () => {
    const bag = addToBag(addToBag(EMPTY_BAG, coffee, 2), jollof);
    expect(toOrderItems(bag)).toEqual([
      { size_id: COFFEE, quantity: 2 },
      { size_id: JOLLOF, quantity: 1 },
    ]);
  });
});

describe("reading a saved bag", () => {
  it("keeps a valid saved bag", () => {
    const saved = [{ ...coffee, quantity: 2 }];
    expect(parseBag(saved)).toEqual(saved);
  });

  it("starts empty when the saved data isn't a list", () => {
    expect(parseBag(null)).toBe(EMPTY_BAG);
    expect(parseBag({ sizeId: COFFEE })).toBe(EMPTY_BAG);
    expect(parseBag("[]")).toBe(EMPTY_BAG);
  });

  it("drops lines that were damaged or edited by hand", () => {
    const saved = [
      { ...coffee, quantity: 2 },
      { ...jollof, quantity: 999 }, // too many
      { ...jollof, pricePesewas: -1, quantity: 1 }, // negative price
      { ...jollof, sizeId: "not-an-id", quantity: 1 }, // bad id
      { ...jollof, quantity: 1.5 }, // not a whole number
    ];
    expect(parseBag(saved)).toEqual([{ ...coffee, quantity: 2 }]);
  });

  it("keeps only the first line when a size appears twice", () => {
    const saved = [
      { ...coffee, quantity: 2 },
      { ...coffee, quantity: 5 },
    ];
    expect(parseBag(saved)).toEqual([{ ...coffee, quantity: 2 }]);
  });
});
