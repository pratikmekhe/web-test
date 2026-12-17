import type { SupabaseClient } from "@supabase/supabase-js";

// Only the public anon/publishable key belongs here. The leads table allows
// insert-only for the public (templates/sql/supabase-leads.sql in cinematic-web).
// The client library is loaded on first submit, not with the page.
let client: SupabaseClient | null = null;

export async function getSupabase(): Promise<SupabaseClient | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  if (!client) {
    const { createClient } = await import("@supabase/supabase-js");
    client = createClient(url, key, { auth: { persistSession: false } });
  }
  return client;
}
