"use server";

import { LIMITS, orderErrorMessage, parseCheckout, type CheckoutFields } from "@/lib/checkout";
import { createSecretClient } from "@/lib/supabase/secret";

export type CheckoutState =
  | { status: "idle" }
  | {
      status: "error";
      message: string;
      fieldErrors: Partial<Record<CheckoutFields, string>>;
      values: Record<CheckoutFields, string>;
    }
  | { status: "ok"; orderId: string };

const TRY_AGAIN = "We couldn't place your order just now. Please try again in a moment.";

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();

// Runs on the server when the customer taps "Place order".
export async function placeOrder(_previous: CheckoutState, formData: FormData): Promise<CheckoutState> {
  const values = {
    name: String(formData.get("name") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    note: String(formData.get("note") ?? ""),
  };
  const fail = (message: string, fieldErrors: Partial<Record<CheckoutFields, string>> = {}): CheckoutState => ({
    status: "error",
    message,
    fieldErrors,
    values,
  });

  // A hidden field that people never see. Only bots fill it in.
  if (String(formData.get("website") ?? "") !== "") {
    return fail(TRY_AGAIN);
  }

  const parsed = parseCheckout({ ...values, items: formData.get("items") });
  if (!parsed.ok) {
    return fail(parsed.message, parsed.fieldErrors);
  }
  const { name, phone, note, items } = parsed.data;

  const supabase = createSecretClient();

  // Limits against floods of fake orders, which would also use up the stock.
  const [byPhone, overall] = await Promise.all([
    supabase
      .from("orders")
      .select("id", { count: "exact", head: true })
      .eq("customer_phone", phone)
      .gte("created_at", minutesAgo(LIMITS.perPhone.minutes)),
    supabase
      .from("orders")
      .select("id", { count: "exact", head: true })
      .gte("created_at", minutesAgo(LIMITS.overall.minutes)),
  ]);

  if (byPhone.error || overall.error) {
    console.error("checkout: couldn't check the order limits", byPhone.error ?? overall.error);
    return fail(TRY_AGAIN);
  }
  if ((byPhone.count ?? 0) >= LIMITS.perPhone.orders) {
    return fail(
      `This phone number has placed ${LIMITS.perPhone.orders} orders in the last ${LIMITS.perPhone.minutes} minutes. Please wait a few minutes before ordering again.`,
    );
  }
  if ((overall.count ?? 0) >= LIMITS.overall.orders) {
    return fail("We're getting a lot of orders right now. Please try again in a few minutes.");
  }

  // Only size ids and quantities go to the database. It looks up every price itself.
  const { data, error } = await supabase
    .rpc("place_order", { p_name: name, p_phone: phone, p_note: note, p_items: items })
    .single();

  if (error) {
    const known = /^(OUT_OF_STOCK:|CAFE_CLOSED$|ORDERS_PAUSED$|ITEM_UNAVAILABLE$|INVALID_)/.test(error.message);
    if (!known) console.error("checkout: place_order failed", error);
    return fail(orderErrorMessage(error.message));
  }

  const order = data as { order_id: string; order_number: string; total_pesewas: number };
  return { status: "ok", orderId: order.order_id };
}
