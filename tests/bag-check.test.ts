import { describe, expect, it } from "vitest";
import { addToBag, EMPTY_BAG } from "@/lib/bag";
import { checkBag, type LiveSize } from "@/lib/bag-check";

const COFFEE = "3f6c2a9e-8b1d-4c3e-9a7f-1d2e3f4a5b6c";
const JOLLOF = "7a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d";
const coffee = { sizeId: COFFEE, itemName: "Iced coffee", sizeLabel: "Regular", pricePesewas: 3500 };
const jollof = { sizeId: JOLLOF, itemName: "Jollof rice and chicken", sizeLabel: "Large", pricePesewas: 8500 };

const live = (over: Partial<Record<string, Partial<LiveSize>>> = {}): Record<string, LiveSize> => ({
  [COFFEE]: { pricePesewas: 3500, soldOut: false, fewLeft: null, ...over[COFFEE] },
  [JOLLOF]: { pricePesewas: 8500, soldOut: false, fewLeft: null, ...over[JOLLOF] },
});

describe("checking the bag against the live menu", () => {
  it("is ready to order when nothing has changed", () => {
    const result = checkBag(addToBag(addToBag(EMPTY_BAG, coffee, 2), jollof), live());
    expect(result.canOrder).toBe(true);
    expect(result.problems).toBe(0);
    expect(result.totalPesewas).toBe(2 * 3500 + 8500);
  });

  it("uses today's price when a price has changed, and can still order", () => {
    const result = checkBag(addToBag(EMPTY_BAG, coffee, 2), live({ [COFFEE]: { pricePesewas: 4000 } }));
    expect(result.lines[0].status).toEqual({ kind: "price_changed", oldPricePesewas: 3500 });
    expect(result.totalPesewas).toBe(8000);
    expect(result.canOrder).toBe(true);
  });

  it("blocks ordering when a size has sold out, and leaves it out of the total", () => {
    const result = checkBag(addToBag(addToBag(EMPTY_BAG, coffee), jollof), live({ [JOLLOF]: { soldOut: true } }));
    expect(result.lines[1].status).toEqual({ kind: "sold_out" });
    expect(result.totalPesewas).toBe(3500);
    expect(result.problems).toBe(1);
    expect(result.canOrder).toBe(false);
  });

  it("blocks ordering when a size is no longer on the menu", () => {
    const menu = live();
    delete menu[JOLLOF];
    const result = checkBag(addToBag(EMPTY_BAG, jollof), menu);
    expect(result.lines[0].status).toEqual({ kind: "unavailable" });
    expect(result.lines[0].livePricePesewas).toBe(null);
    expect(result.canOrder).toBe(false);
  });

  it("blocks ordering when the bag asks for more than are left", () => {
    const result = checkBag(addToBag(EMPTY_BAG, coffee, 5), live({ [COFFEE]: { fewLeft: 3 } }));
    expect(result.lines[0].status).toEqual({ kind: "too_many", left: 3 });
    expect(result.canOrder).toBe(false);
  });

  it("is fine when the bag asks for exactly what is left", () => {
    const result = checkBag(addToBag(EMPTY_BAG, coffee, 3), live({ [COFFEE]: { fewLeft: 3 } }));
    expect(result.canOrder).toBe(true);
  });

  it("can't order an empty bag", () => {
    const result = checkBag(EMPTY_BAG, live());
    expect(result.canOrder).toBe(false);
    expect(result.totalPesewas).toBe(0);
  });
});
