// cinematic-web: signing in to the admin page (server only).
import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { admin } from "./admin-config";
import { query, together } from "./admin-db";
import { hashPassword, passwordMatches, passwordProblem } from "./admin-password";
import { addressOf } from "./request-safety";

export type User = { id: string; email: string; name: string };
const HOURS = 12; // then sign in again
const COOKIE = process.env.NODE_ENV === "production" ? "__Host-site-admin" : "site-admin-dev";
const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const token = () => randomBytes(32).toString("base64url");

const cookie = (value: string, seconds: number) =>
  `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${seconds}${process.env.NODE_ENV === "production" ? "; Secure" : ""}`;
export const signedOutCookie = () => cookie("", 0);
function cookieOf(request: Request): string {
  for (const part of (request.headers.get("cookie") ?? "").split(";")) {
    const i = part.indexOf("=");
    if (part.slice(0, i).replace(/^ /, "") === COOKIE) return part.slice(i + 1).trim();
  }
  return "";
}

/** The visitor's address, only as a one-way code. */
const visitor = (request: Request) => sha(`admin|${addressOf(request)}`);

/** Counts this try first and only then allows it, one at a time, so a burst can't slip through. */
async function allowed(rules: [key: string, most: number, minutes: number][]): Promise<boolean> {
  return together(async (c) => {
    let ok = true;
    for (const [key, most, minutes] of [...rules].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
      await c.query("select pg_advisory_xact_lock(hashtextextended($1, 3))", [key]);
      const { rows } = await c.query("select count(*)::int as n from admin_attempts where key = $1 and at > now() - make_interval(mins => $2)", [key, minutes]);
      if (rows[0].n >= most) ok = false;
    }
    if (ok) for (const [key] of rules) await c.query("insert into admin_attempts (key) values ($1)", [key]);
    if (Math.random() < 0.05) {
      await c.query("delete from admin_attempts where at < now() - interval '1 day'");
      await c.query("delete from admin_sessions where expires_at < now()");
      await c.query("delete from admin_resets where expires_at < now()");
    }
    return ok;
  });
}

// Checking a password is slow on purpose. Two at a time and a short queue, so a flood of tries can't stall the whole site.
let running = 0;
const queue: (() => void)[] = [];
const full = () => running >= 2 && queue.length >= 20;
async function inTurn<T>(work: () => Promise<T>): Promise<T | "busy"> {
  if (running < 2) running++;
  else if (full()) return "busy";
  else await new Promise<void>((go) => queue.push(go)); // takes over the place of the one that finishes
  try { return await work(); } finally { const next = queue.shift(); if (next) next(); else running--; }
}

/** Signs in only if the password is still the one just checked: it may be changed at this very moment. */
const START = `with u as (select id from admin_users where id = $2 and password_hash = $3 and not disabled for share)
  insert into admin_sessions (token_hash, user_id, expires_at) select $1, id, now() + make_interval(hours => $4) from u returning user_id`;

let nobody: Promise<string> | undefined; // compared against when the email is unknown, so both answers take as long
const pairKey = (request: Request, email: string) => sha(`in|${visitor(request)}|${email}`);
const emailKey = (email: string) => sha(`in|${email}`);

export async function signIn(request: Request, email: string, password: string): Promise<{ user: User; cookie: string } | "wrong" | "wait" | "busy"> {
  email = email.trim().toLowerCase();
  if (full()) return "busy"; // asked before anything is counted: a try nobody looked at must not lock the owner out
  const pair = pairKey(request, email);
  const from = sha(`in|${visitor(request)}`);
  if (!(await allowed([[pair, 5, 15], [from, 15, 15], [emailKey(email), 40, 60]]))) return "wait";
  const [row] = await query<User & { password_hash: string }>("select id, email, name, password_hash from admin_users where email = $1 and not disabled", [email]);
  const spare = await (nobody ??= hashPassword(token())); // always waited for: the first try after a start must not tell either
  const ok = await inTurn(() => passwordMatches(password.slice(0, 200), row?.password_hash ?? spare));
  if (ok === "busy") { // the line filled up in the meantime: take this try back
    await query("delete from admin_attempts where ctid in (select distinct on (key) ctid from admin_attempts where key = any($1) order by key, at desc)", [[pair, from, emailKey(email)]]);
    return "busy";
  }
  if (!row || !ok) return "wrong";
  const secret = token();
  if (!(await query(START, [sha(secret), row.id, row.password_hash, HOURS])).length) return "wrong";
  await query("delete from admin_attempts where key = $1", [pair]);
  return { user: { id: row.id, email: row.email, name: row.name }, cookie: cookie(secret, HOURS * 3600) };
}

export async function whoIs(request: Request): Promise<User | null> {
  const secret = cookieOf(request);
  if (!/^[\w-]{43}$/.test(secret)) return null;
  const [user] = await query<User>(
    "select u.id, u.email, u.name from admin_sessions s join admin_users u on u.id = s.user_id where s.token_hash = $1 and s.expires_at > now() and not u.disabled",
    [sha(secret)],
  );
  return user ?? null;
}

export async function signOut(request: Request): Promise<void> {
  await query("delete from admin_sessions where token_hash = $1", [sha(cookieOf(request))]);
}

const problemWith = (password: string, user: User) => passwordProblem(password, [user.name, user.email.split("@")[0], admin.siteName]);

/** Changing the password signs out every other computer. */
export async function changePassword(request: Request, user: User, old: string, next: string): Promise<string> {
  if (!(await allowed([[sha(`change|${user.id}`), 5, 15]]))) return "Too many tries. Please wait 15 minutes.";
  const [row] = await query<{ password_hash: string }>("select password_hash from admin_users where id = $1", [user.id]);
  if (!row || !(await passwordMatches(old.slice(0, 200), row.password_hash))) return "Your current password isn't right.";
  const problem = problemWith(next, user);
  if (problem) return problem;
  const hash = await hashPassword(next);
  await together(async (c) => {
    await c.query("update admin_users set password_hash = $2 where id = $1", [user.id, hash]);
    await c.query("delete from admin_sessions where user_id = $1 and token_hash <> $2", [user.id, sha(cookieOf(request))]);
    await c.query("delete from admin_resets where user_id = $1", [user.id]);
  });
  return "";
}

export const canEmail = () => !!(process.env.RESEND_API_KEY && process.env.ADMIN_EMAIL_FROM && process.env.SITE_URL);

/** Runs after the answer has gone out, so nobody can tell from the time or the words whether the email exists.
 *  3 per half hour, as long as a link works: a stranger who uses them up has then sent the owner a link that still works.
 *  And 10 a day from one address, so that one stranger can't use up the emails that bookings and orders need too. */
export async function sendReset(request: Request, email: string): Promise<void> {
  email = email.trim().toLowerCase();
  if (!canEmail() || !(await allowed([[sha(`reset|${email}`), 3, 30], [sha(`reset|${visitor(request)}`), 10, 1440]]))) return;
  const [user] = await query<User>("select id, email, name from admin_users where email = $1 and not disabled", [email]);
  if (!user) return;
  const secret = token();
  await query("insert into admin_resets (token_hash, user_id, expires_at) values ($1, $2, now() + interval '30 minutes')", [sha(secret), user.id]);
  // The address comes from our settings, never from the request: a forged Host header must not end up in this link.
  const link = `${process.env.SITE_URL!.replace(/\/$/, "")}/admin#reset=${secret}`;
  const res = await fetch(process.env.RESEND_API_URL ?? "https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.ADMIN_EMAIL_FROM, to: [user.email], subject: `New password for ${admin.siteName}`,
      text: `Choose a new password here. The link works once, for 30 minutes:\n${link}\n\nDidn't ask for this? Ignore this email: nothing has changed.\n`,
    }),
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) console.error("admin: reset email not sent, status", res.status);
}

/** The emailed link proves who it is, so it also signs in. That way nobody can keep the owner out by trying wrong passwords. */
export async function resetPassword(request: Request, secret: string, next: string): Promise<{ cookie: string } | { problem: string }> {
  const gone = { problem: "This link has expired or was already used. Please ask for a new one." };
  if (!/^[\w-]{43}$/.test(secret)) return gone;
  if (!(await allowed([[sha(`use-reset|${visitor(request)}`), 10, 15]]))) return { problem: "Too many tries. Please wait 15 minutes." };
  const [user] = await query<User>(
    "select u.id, u.email, u.name from admin_resets r join admin_users u on u.id = r.user_id where r.token_hash = $1 and r.expires_at > now() and not u.disabled",
    [sha(secret)],
  );
  if (!user) return gone;
  const problem = problemWith(next, user);
  if (problem) return { problem }; // the link stays good for another try
  const hash = await hashPassword(next);
  const session = token();
  return together(async (c) => {
    const used = await c.query("delete from admin_resets where token_hash = $1", [sha(secret)]);
    if (used.rowCount !== 1) return gone; // two people used it at the same moment: only one wins
    await c.query("update admin_users set password_hash = $2 where id = $1", [user.id, hash]);
    await c.query("delete from admin_resets where user_id = $1", [user.id]);
    await c.query("delete from admin_sessions where user_id = $1", [user.id]);
    await c.query("delete from admin_attempts where key in ($1, $2)", [pairKey(request, user.email), emailKey(user.email)]);
    return (await c.query(START, [sha(session), user.id, hash, HOURS])).rowCount ? { cookie: cookie(session, HOURS * 3600) } : gone;
  });
}
