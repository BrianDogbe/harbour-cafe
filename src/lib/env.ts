// Reads the Supabase settings from .env.local and stops with a clear message if one is missing.
// NEXT_PUBLIC_ values are safe in the browser; SUPABASE_SECRET_KEY must only ever be read on the server.

function required(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(`Missing ${name}. Add it to .env.local (see README).`);
  }
  return value;
}

// The project URL must be just the address, e.g. https://abcdefgh.supabase.co.
// The Supabase library adds paths like /rest/v1 itself, so an extra path breaks every request.
function projectUrl(value: string): string {
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL isn't a valid web address. It should look like https://abcdefgh.supabase.co");
  }
  if (parsed.pathname !== "/" || parsed.search || parsed.hash) {
    throw new Error(
      `NEXT_PUBLIC_SUPABASE_URL should be just ${parsed.origin}, with nothing after it (remove "${parsed.pathname}${parsed.search}${parsed.hash}").`,
    );
  }
  return parsed.origin;
}

export function publicSupabaseEnv() {
  return {
    url: projectUrl(required("NEXT_PUBLIC_SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL)),
    publishableKey: required(
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    ),
  };
}
