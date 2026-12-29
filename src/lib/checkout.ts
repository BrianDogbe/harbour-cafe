import { z } from "zod";
import { MAX_LINES, MAX_QUANTITY } from "@/lib/bag";

// Checks what the checkout form sends, before anything touches the database.

export const LIMITS = {
  perPhone: { orders: 3, minutes: 10 }, // one phone number
  overall: { orders: 40, minutes: 5 }, // the whole café
} as const;

// Turns the ways people write a Ghana number into one form: +233 and 9 digits.
// "024 123 4567", "0241234567", "+233 24 123 4567" and "233241234567" all become "+233241234567".
export function normalizeGhanaPhone(input: string): string | null {
  const compact = input.replace(/[\s\-().]/g, "");
  let local: string;
  if (/^\+233\d{9}$/.test(compact)) local = compact.slice(4);
  else if (/^233\d{9}$/.test(compact)) local = compact.slice(3);
  else if (/^0\d{9}$/.test(compact)) local = compact.slice(1);
  else return null;
  // Ghana mobile and landline numbers start with 2, 3 or 5 after the 0.
  if (!/^[235]\d{8}$/.test(local)) return null;
  return `+233${local}`;
}

const itemsSchema = z
  .array(
    z.object({
      size_id: z.uuid(),
      quantity: z.number().int().min(1).max(MAX_QUANTITY),
    }),
  )
  .min(1)
  .max(MAX_LINES);

export type CheckoutFields = "name" | "phone" | "note";

export type ParsedCheckout =
  | {
      ok: true;
      data: { name: string; phone: string; note: string | null; items: z.infer<typeof itemsSchema> };
    }
  | { ok: false; message: string; fieldErrors: Partial<Record<CheckoutFields, string>> };

export function parseCheckout(input: { name: unknown; phone: unknown; note: unknown; items: unknown }): ParsedCheckout {
  const fieldErrors: Partial<Record<CheckoutFields, string>> = {};

  const name = typeof input.name === "string" ? input.name.trim().replace(/\s+/g, " ") : "";
  if (name.length < 2) fieldErrors.name = "Enter your name, so we know whose order it is.";
  else if (name.length > 60) fieldErrors.name = "Use 60 characters or fewer for your name.";

  const phone = typeof input.phone === "string" ? normalizeGhanaPhone(input.phone) : null;
  if (!phone) fieldErrors.phone = "Enter a Ghana phone number, like 024 123 4567.";

  const note = typeof input.note === "string" ? input.note.trim() : "";
  if (note.length > 300) fieldErrors.note = "Keep the note to 300 characters or fewer.";

  if (Object.keys(fieldErrors).length > 0 || !phone) {
    return { ok: false, message: "Check the details marked above.", fieldErrors };
  }

  let rawItems: unknown;
  try {
    rawItems = typeof input.items === "string" ? JSON.parse(input.items) : null;
  } catch {
    rawItems = null;
  }
  const items = itemsSchema.safeParse(rawItems);
  if (!items.success) {
    return { ok: false, message: "Your bag couldn't be read. Go back to the menu and add your items again.", fieldErrors };
  }

  return { ok: true, data: { name, phone, note: note || null, items: items.data } };
}

// Turns the database's error codes into messages a customer understands.
export function orderErrorMessage(databaseMessage: string): string {
  if (databaseMessage.startsWith("OUT_OF_STOCK:")) {
    const what = databaseMessage.slice("OUT_OF_STOCK:".length).trim();
    return `Sorry, there isn't enough ${what} left. Lower the amount or remove it, then try again.`;
  }
  switch (databaseMessage) {
    case "CAFE_CLOSED":
      return "The café has just closed, so it can't take your order. Your bag is saved for next time.";
    case "ORDERS_PAUSED":
      return "The kitchen has just paused orders. Your bag is saved, so try again in a little while.";
    case "ITEM_UNAVAILABLE":
      return "Something in your bag is no longer on the menu. Reload this page to see which item.";
    case "INVALID_ITEMS":
    case "INVALID_QUANTITY":
      return "Your bag couldn't be read. Go back to the menu and add your items again.";
    default:
      return "We couldn't place your order just now. Please try again in a moment.";
  }
}
