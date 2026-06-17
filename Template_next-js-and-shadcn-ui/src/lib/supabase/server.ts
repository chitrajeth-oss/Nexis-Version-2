import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Server-side client for Route Handlers / server actions.
 * Prefer `SUPABASE_SERVICE_ROLE_KEY` so inserts bypass RLS (see SQL file comments).
 * Falls back to the anon key only for local experiments (writes fail if RLS blocks).
 */
export function createServerSupabaseClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRole = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const key = serviceRole ?? anon;
  if (!url || !key) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL and a Supabase key (service role or anon)");
  }
  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
