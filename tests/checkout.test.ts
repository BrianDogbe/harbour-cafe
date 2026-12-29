import { describe, expect, it } from "vitest";
import { normalizeGhanaPhone, orderErrorMessage, parseCheckout } from "@/lib/checkout";

const COFFEE = "3f6c2a9e-8b1d-4c3e-9a7f-1d2e3f4a5b6c";
const items = JSON.stringify([{ size_id: COFFEE, quantity: 2 }]);
const good = { name: "Ama Mensah", phone: "024 123 4567", note: "", items };

describe("phone numbers", () => {
  it("accepts the usual ways of writing a Ghana number", () => {
    for (const written of ["0241234567", "024 123 4567", "024-123-4567", "+233 24 123 4567", "+233241234567", "233241234567", "(024) 123 4567"]) {
      expect(normalizeGhanaPhone(written)).toBe("+233241234567");
    }
  });

  it("rejects numbers that aren't Ghanaian or are the wrong length", () => {
    for (const written of ["", "12345", "024123456", "02412345678", "+44 7700 900123", "0141234567", "+2330241234567", "024 123 456a"]) {
      expect(normalizeGhanaPhone(written)).toBe(null);
    }
  });
});

describe("the checkout form", () => {
  it("accepts good details and cleans them up", () => {
    const result = parseCheckout({ ...good, name: "  Ama   Mensah ", note: "  No pepper please  " });
    expect(result).toEqual({
      ok: true,
      data: { name: "Ama Mensah", phone: "+233241234567", note: "No pepper please", items: [{ size_id: COFFEE, quantity: 2 }] },
    });
  });

  it("treats an empty note as no note", () => {
    const result = parseCheckout(good);
    expect(result.ok && result.data.note).toBe(null);
  });

  it("explains each problem next to its field", () => {
    const result = parseCheckout({ ...good, name: "A", phone: "123", note: "x".repeat(301) });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(Object.keys(result.fieldErrors).sort()).toEqual(["name", "note", "phone"]);
    }
  });

  it("refuses a bag that was tampered with", () => {
    const bad = [
      "not json",
      JSON.stringify([]),
      JSON.stringify([{ size_id: "not-an-id", quantity: 1 }]),
      JSON.stringify([{ size_id: COFFEE, quantity: 0 }]),
      JSON.stringify([{ size_id: COFFEE, quantity: 21 }]),
      JSON.stringify([{ size_id: COFFEE, quantity: 1.5 }]),
    ];
    for (const value of bad) {
      expect(parseCheckout({ ...good, items: value }).ok).toBe(false);
    }
  });

  it("never passes prices on, even if the browser sends them", () => {
    const result = parseCheckout({ ...good, items: JSON.stringify([{ size_id: COFFEE, quantity: 1, price_pesewas: 1 }]) });
    expect(result.ok && result.data.items).toEqual([{ size_id: COFFEE, quantity: 1 }]);
  });
});

describe("database errors shown to customers", () => {
  it("names the item that ran out", () => {
    expect(orderErrorMessage("OUT_OF_STOCK:Iced coffee (Large)")).toBe(
      "Sorry, there isn't enough Iced coffee (Large) left. Lower the amount or remove it, then try again.",
    );
  });

  it("gives a plain message for anything unexpected", () => {
    expect(orderErrorMessage("something odd")).toBe("We couldn't place your order just now. Please try again in a moment.");
  });
});
