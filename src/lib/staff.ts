import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";

export type Staff = { userId: string; name: string; role: "staff" | "manager" };

// The signed-in person, if they're on the staff list. Row-level security lets each person read
// only their own staff row, so this can't be used to look anyone else up.
export async function getStaff(): Promise<Staff | null> {
  // Staff pages always run fresh for each visit. Supabase reads the current time to check that the
  // sign-in hasn't expired, which Next.js doesn't allow while preparing a page ahead of time.
  await connection();
  const supabase = await createServerSupabase();
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims?.sub;
  if (!userId) return null;

  const { data } = await supabase.from("staff").select("display_name, role").eq("user_id", userId).maybeSingle();
  if (!data) return null;
  return { userId, name: data.display_name as string, role: data.role as Staff["role"] };
}

export async function requireStaff(): Promise<Staff> {
  const staff = await getStaff();
  if (!staff) redirect("/admin/login");
  return staff;
}
