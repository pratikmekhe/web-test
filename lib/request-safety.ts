// cinematic-web: safety helpers for everything that anybody can call. The contact form, booking-flow, online-shop and
// client-admin all bring this same file: keep one copy.
import "server-only";
import { isIPv6 } from "node:net";

/** Who is asking, for limits. Trusts only the address our own proxy added: the last one (LEADS_TRUSTED_PROXY_HOPS=2
 *  behind two proxies). With no proxy in front a visitor can invent it, so never open the site's own port to the internet. */
export function addressOf(request: Request): string {
  const hops = Math.max(1, Math.floor(Number(process.env.LEADS_TRUSTED_PROXY_HOPS)) || 1);
  const chain = (request.headers.get("x-forwarded-for") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const ip = (chain[chain.length - hops] ?? "").toLowerCase().replace(/^\[|\](:\d+)?$|%.*$/g, "");
  const v4 = ip.match(/^(?:::ffff:)?(\d{1,3}(?:\.\d{1,3}){3})(?::\d+)?$/); // some proxies add ":port", new for every connection
  if (v4) return v4[1];
  if (!isIPv6(ip)) return "unknown";
  // One home or server has 18 billion billion IPv6 addresses. Only the first half says who it is.
  const [head, tail] = ip.split("::").map((s) => (s ? s.split(":") : []));
  const zeros = tail ? 8 - head.length - tail.length - (ip.includes(".") ? 1 : 0) : 0;
  return [...head, ...Array<string>(zeros).fill("0"), ...(tail ?? [])].slice(0, 4).map((g) => g.replace(/^0+(?=.)/, "")).join(":");
}

/** The database address without "?sslmode=..." and the like: those would quietly win over DATABASE_SSL and DATABASE_CA. */
export function databaseAddress(url: string | undefined): string | undefined {
  const { DATABASE_SSL, DATABASE_CA } = process.env;
  if (/[?&]sslmode=disable\b/.test(url ?? "") && DATABASE_SSL !== "disable") console.warn('database: "sslmode=disable" in the address is not used. For a database in your own private network set DATABASE_SSL=disable.');
  if (/[?&]sslrootcert=/.test(url ?? "") && !DATABASE_CA) console.warn('database: "sslrootcert" in the address is not used. Put the certificate in DATABASE_CA.');
  return url?.replace(/([?&])(?:sslmode|ssl|sslrootcert|uselibpqcompat|channel_binding)=[^&]*/g, "$1");
}

/** Reads at most `max` bytes, whatever the sender claims. null = too big. */
export async function readBody(request: Request, max: number): Promise<Buffer | null> {
  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = request.body?.getReader();
  while (reader) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > max) { await reader.cancel(); return null; }
    chunks.push(value);
  }
  return Buffer.concat(chunks);
}
