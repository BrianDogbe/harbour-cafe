"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createServerSupabase } from "@/lib/supabase/server";

// Staff actions. Each one runs as the signed-in person, so the database's own rules decide
// whether they're allowed: staff can move orders and restock, only managers can pause orders.

export type ActionResult = { ok: boolean; message: string };
const idle: ActionResult = { ok: true, message: "" };

const STAFF_ERRORS: Record<string, string> = {
  NOT_STAFF: "This account isn't on the staff list.",
  ORDER_NOT_FOUND: "That order no longer exists.",
  ORDER_FINISHED: "That order is already finished. The list has been refreshed.",
  INVALID_STATUS_CHANGE: "That order has already moved on. The list has been refreshed.",
  SIZE_NOT_FOUND: "That menu item no longer exists.",
  INVALID_STOCK: "Enter a stock number from 0 to 10,000.",
  INVALID_REASON: "Choose whether this is a restock or a correction.",
};

const staffError = (message: string) => STAFF_ERRORS[message] ?? "That didn't work. Please try again.";

// ------------------------------------------------------------------ sign in ----
const signInSchema = z.object({
  email: z.email(),
  password: z.string().min(1).max(200),
});

export async function signIn(_previous: ActionResult, formData: FormData): Promise<ActionResult> {
  const parsed = signInSchema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) {
    return { ok: false, message: "Enter your email address and password." };
  }

  const supabase = await createServerSupabase();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error || !data.user) {
    // The same message for a wrong email or a wrong password, so it doesn't reveal which accounts exist.
    return { ok: false, message: "That email and password don't match a staff account." };
  }

  const { data: staff } = await supabase.from("staff").select("role").eq("user_id", data.user.id).maybeSingle();
  if (!staff) {
    await supabase.auth.signOut();
    return { ok: false, message: "That email and password don't match a staff account." };
  }

  redirect("/admin");
}

export async function signOut() {
  const supabase = await createServerSupabase();
  await supabase.auth.signOut();
  redirect("/admin/login");
}

// ------------------------------------------------------------------- orders ----
const statusSchema = z.object({
  orderId: z.uuid(),
  status: z.enum(["preparing", "ready", "collected", "cancelled"]),
});

export async function changeOrderStatus(_previous: ActionResult, formData: FormData): Promise<ActionResult> {
  const parsed = statusSchema.safeParse({ orderId: formData.get("orderId"), status: formData.get("status") });
  if (!parsed.success) return { ok: false, message: "That didn't work. Please try again." };

  const supabase = await createServerSupabase();
  const { error } = await supabase.rpc("set_order_status", {
    p_order: parsed.data.orderId,
    p_status: parsed.data.status,
  });

  refresh();
  if (error) return { ok: false, message: staffError(error.message) };
  return idle;
}

// -------------------------------------------------------------------- stock ----
const stockSchema = z.object({
  sizeId: z.uuid(),
  // Digits only: a blank box must be refused, not read as 0.
  stock: z
    .string()
    .trim()
    .regex(/^\d{1,5}$/)
    .transform(Number)
    .pipe(z.number().int().min(0).max(10000)),
  reason: z.enum(["restock", "correction"]),
});

export async function adjustStock(_previous: ActionResult, formData: FormData): Promise<ActionResult> {
  const parsed = stockSchema.safeParse({
    sizeId: formData.get("sizeId"),
    stock: formData.get("stock"),
    reason: formData.get("reason"),
  });
  if (!parsed.success) return { ok: false, message: "Enter a whole number from 0 to 10,000." };

  const supabase = await createServerSupabase();
  const { error } = await supabase.rpc("adjust_stock", {
    p_size: parsed.data.sizeId,
    p_new_stock: parsed.data.stock,
    p_reason: parsed.data.reason,
  });

  refresh();
  if (error) return { ok: false, message: staffError(error.message) };
  return { ok: true, message: "Saved." };
}

// --------------------------------------------------------- pause (managers) ----
export async function setAcceptingOrders(_previous: ActionResult, formData: FormData): Promise<ActionResult> {
  const accepting = formData.get("accepting") === "true";

  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("cafe_settings")
    .update({ accepting_orders: accepting })
    .eq("id", true)
    .select("accepting_orders");

  refresh();
  if (error) return { ok: false, message: "That didn't work. Please try again." };
  // Row-level security quietly changes nothing for someone who isn't a manager.
  if (!data || data.length === 0) return { ok: false, message: "Only managers can pause or restart orders." };
  return idle;
}
