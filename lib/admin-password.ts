// cinematic-web: password storage and rules. Used by the server and by scripts/admin-user.mjs. No packages.
import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto";

const N = 32768, R = 8, P = 3, SIZE = 32; // about 0.1-0.3 s and 32 MB per try: slow on purpose
const derive = (password: string, salt: Buffer, o: ScryptOptions) =>
  new Promise<Buffer>((ok, no) => scrypt(password.normalize("NFKC"), salt, SIZE, { ...o, maxmem: 96 * 1024 * 1024 }, (e, k) => (e ? no(e) : ok(k))));

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  return `scrypt$${N}$${R}$${P}$${salt.toString("base64url")}$${(await derive(password, salt, { N, r: R, p: P })).toString("base64url")}`;
}

export async function passwordMatches(password: string, stored: string): Promise<boolean> {
  const [kind, n, r, p, salt, hash] = stored.split("$");
  if (kind !== "scrypt" || !hash) return false;
  const want = Buffer.from(hash, "base64url");
  const got = await derive(password, Buffer.from(salt, "base64url"), { N: +n, r: +r, p: +p });
  return want.length === got.length && timingSafeEqual(want, got);
}

const COMMON = ["password", "123456", "qwerty", "asdfgh", "abcdefgh", "abcdef", "letmein", "welcome", "admin", "iloveyou", "abc123", "changeme", "spring", "summer", "autumn", "winter"];
/** Length is what counts. Returns what is wrong, or "" if it is fine. */
export function passwordProblem(password: string, about: string[]): string {
  const p = password.toLowerCase();
  if (password.length < 12) return "Please use at least 12 characters. Three or four unrelated words work well.";
  if (password.length > 200) return "Please keep it under 200 characters.";
  if (new Set(p).size < 5) return "That one is too easy to guess.";
  const names = about.flatMap((a) => a.toLowerCase().split(/[^\p{L}\d]+/u)).filter((w) => w.length > 2); // word by word: "Rao Bakery" is also raobakery
  const left = [...COMMON, ...names].sort((a, b) => b.length - a.length).reduce((s, w) => s.replaceAll(w, ""), p);
  return left.replace(/[\d\W_]/g, "").length < 6 && left.length < 10 ? "That one is too easy to guess: it's mostly a common word, your name or the site's name." : "";
}
