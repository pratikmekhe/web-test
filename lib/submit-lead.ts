// cinematic-web: one submit function for every lead store.
// - NEXT_PUBLIC_LEADS_ENDPOINT set  → POST JSON to that endpoint (cPanel PHP, WordPress plugin, any server route)
// - otherwise, Supabase env set     → insert into Supabase (lazy-loaded client)
// - neither                         → "not connected" (never fail silently)
// Copy to lib/submit-lead.ts in the site.

export type Lead = { name: string; email: string; message: string; company?: string };
export type LeadResult =
  | { ok: true }
  | { ok: false; reason: "not_connected" | "invalid" | "rate_limited" | "failed"; errors?: Record<string, string> };

export async function submitLead(lead: Lead, elapsedMs: number): Promise<LeadResult> {
  const endpoint = process.env.NEXT_PUBLIC_LEADS_ENDPOINT;

  if (endpoint) {
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...lead, elapsed: elapsedMs }),
      });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; errors?: Record<string, string> };
      if (res.ok && json.ok) return { ok: true };
      if (res.status === 422) return { ok: false, reason: "invalid", errors: json.errors };
      if (res.status === 429) return { ok: false, reason: "rate_limited" };
      return { ok: false, reason: "failed" };
    } catch {
      return { ok: false, reason: "failed" };
    }
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (url && key) {
    if (lead.company) return { ok: true }; // honeypot: pretend success
    const { createClient } = await import("@supabase/supabase-js");
    const supabase = createClient(url, key, { auth: { persistSession: false } });
    const { error } = await supabase
      .from("leads")
      .insert({ name: lead.name.trim(), email: lead.email.trim(), message: lead.message.trim() });
    return error ? { ok: false, reason: "failed" } : { ok: true };
  }

  return { ok: false, reason: "not_connected" };
}
