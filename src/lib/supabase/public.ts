import "server-only";
import { createClient } from "@supabase/supabase-js";
import { publicSupabaseEnv } from "@/lib/env";

// Reads public data (menu, hours, settings) as an ordinary visitor.
// Row-level security decides what it can see, exactly as it would for anyone on the internet.
export function createPublicClient() {
  const { url, publishableKey } = publicSupabaseEnv();
  return createClient(url, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
