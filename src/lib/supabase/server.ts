import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { publicSupabaseEnv } from "@/lib/env";

// For staff pages and staff actions: acts as the signed-in person, read from their cookies,
// so row-level security applies to them exactly as it would in the database.
export async function createServerSupabase() {
  const { url, publishableKey } = publicSupabaseEnv();
  const cookieStore = await cookies();

  return createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Pages can't set cookies, only actions can. The proxy refreshes the sign-in on every
          // staff request, so nothing is lost here.
        }
      },
    },
  });
}
