"use client";

// cinematic-web: small shared pieces of the admin page. Plain on purpose: the client should see their content, not a design.
import type { ReactNode } from "react";

export const btn = "inline-flex min-h-11 items-center justify-center rounded-md px-4 py-2 font-medium disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700";
export const main = `${btn} bg-slate-900 text-white hover:bg-slate-700`;
export const plain = `${btn} border border-slate-300 bg-white text-slate-900 hover:bg-slate-100`;
export const danger = `${btn} text-red-700 hover:bg-red-50`;
export const box = "mt-1 block min-h-11 w-full rounded-md border border-slate-400 bg-white px-3 py-2 text-base text-slate-900 focus-visible:outline-2 focus-visible:outline-sky-700";

export type Reply = { ok: boolean; error?: string; status: number; [k: string]: unknown };
/** Talks to the server. A lost connection comes back as an answer too, so nothing typed is ever thrown away. */
export async function call(method: "GET" | "POST" | "PUT", path: string, body?: unknown): Promise<Reply> {
  try {
    const raw = body instanceof Blob;
    const r = await fetch(`/api/admin/${path}`, {
      method, cache: "no-store",
      headers: method === "GET" ? {} : { "X-Admin": "1", "Content-Type": raw ? "application/octet-stream" : "application/json" },
      body: method === "GET" ? undefined : raw ? body : JSON.stringify(body ?? {}),
    });
    const j = await r.json().catch(() => ({ ok: false }));
    return { ...j, ok: r.ok && j.ok, status: r.status, error: j.error ?? (r.ok ? undefined : "That didn't work. Please try again.") };
  } catch {
    return { ok: false, status: 0, error: "No connection. Nothing is lost: please try again in a moment." };
  }
}

export function Note({ kind, children }: { kind: "good" | "bad"; children: ReactNode }) {
  return <p className={`rounded-md border p-3 ${kind === "good" ? "border-green-700 bg-green-50 text-green-900" : "border-red-700 bg-red-50 text-red-900"}`}>{children}</p>;
}
export const when = (at: string | null) => (at && new Date(at).getTime() > 0 ? new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(at)) : "");
