// cinematic-web: contact form endpoint as a Next.js Route Handler (server build only - not static export).
// Stores leads in PostgreSQL via `pg` (Cloud SQL, RDS, Azure, Neon, Supabase direct, a VPS...).
// MySQL: see templates/node/lib/leads-db.mysql.ts and swap the import below.
// Server-only env (never NEXT_PUBLIC_): DATABASE_URL, LEADS_SALT, optional LEADS_RATE_LIMIT, LEADS_ALLOWED_ORIGINS.
// Copy to app/api/lead/route.ts and lib/leads-db.ts; set NEXT_PUBLIC_LEADS_ENDPOINT=/api/lead for the form.

import { createHash } from "node:crypto";
import { countRecent, insertLead } from "@/lib/leads-db";

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function json(status: number, body: unknown, origin?: string | null) {
  const headers: Record<string, string> = { "Cache-Control": "no-store" };
  if (origin) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Vary"] = "Origin";
  }
  return Response.json(body, { status, headers });
}

function allowedOrigin(request: Request): string | null {
  const origin = request.headers.get("origin");
  const list = (process.env.LEADS_ALLOWED_ORIGINS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  return origin && list.includes(origin) ? origin : null;
}

export async function OPTIONS(request: Request) {
  const origin = allowedOrigin(request);
  return new Response(null, {
    status: 204,
    headers: origin
      ? { "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", Vary: "Origin" }
      : {},
  });
}

export async function POST(request: Request) {
  const origin = allowedOrigin(request);
  let body: Record<string, unknown>;
  try {
    const raw = await request.text();
    if (raw.length > 20_000) return json(413, { ok: false, error: "too_large" }, origin);
    body = JSON.parse(raw);
  } catch {
    return json(400, { ok: false, error: "bad_json" }, origin);
  }

  const name = String(body.name ?? "").trim();
  const email = String(body.email ?? "").trim();
  const message = String(body.message ?? "").trim();
  const honey = String(body.company ?? "").trim();
  const elapsed = Number(body.elapsed ?? 10_000);

  // Bots fill the hidden field or submit instantly: pretend success, store nothing.
  if (honey || elapsed < 2500) return json(200, { ok: true }, origin);

  const errors: Record<string, string> = {};
  if (!name || name.length > 120) errors.name = "Please tell us your name.";
  if (email.length > 254 || !EMAIL.test(email)) errors.email = "That email doesn't look right.";
  if (!message || message.length > 5000) errors.message = "Please write a short message.";
  if (Object.keys(errors).length) return json(422, { ok: false, errors }, origin);

  if (!process.env.DATABASE_URL) {
    console.error("leads: DATABASE_URL is not set");
    return json(500, { ok: false, error: "not_configured" }, origin);
  }

  // Client IP for rate limiting, stored only as a salted hash. Visitors can send their own x-forwarded-for,
  // so trust the entry added by OUR proxy: the last one (Cloud Run, Caddy, Vercel each append one).
  // Behind N trusted proxies set LEADS_TRUSTED_PROXY_HOPS=N. No proxy at all → every visitor shares "unknown".
  const hops = Math.max(1, Number(process.env.LEADS_TRUSTED_PROXY_HOPS ?? 1));
  const chain = (request.headers.get("x-forwarded-for") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const ip = chain[chain.length - hops] || "unknown"; // (x-real-ip is not used: some proxies pass a visitor-sent one through)
  const ipHash = createHash("sha256").update((process.env.LEADS_SALT ?? "") + ip).digest("hex");

  try {
    const limit = Number(process.env.LEADS_RATE_LIMIT ?? 5);
    if ((await countRecent(ipHash, 10)) >= limit) return json(429, { ok: false, error: "too_many_requests" }, origin);
    await insertLead({ name, email, message, ipHash });
  } catch (err) {
    console.error("leads: database error", err instanceof Error ? err.message : err); // never send DB errors to visitors
    return json(500, { ok: false, error: "server_error" }, origin);
  }
  return json(200, { ok: true }, origin);
}
